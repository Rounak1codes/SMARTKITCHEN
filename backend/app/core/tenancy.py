"""Row-level multi-tenancy.

Every customer-owned table mixes in TenantMixin, which adds organization_id.
Once a session is bound to an organization with set_tenant(), two session
events keep it inside that organization:

- every ORM SELECT / UPDATE / DELETE gets "organization_id = <tenant>" added
  (via with_loader_criteria, which also covers joins and relationship loads);
- every new row is stamped with the tenant's organization_id on flush, and a
  row that names a different organization is refused.

Request sessions are bound in api/deps.get_current_user. A session that was
never bound (login, signup, startup, background jobs) is unscoped and must
pick its organization explicitly.
"""
from typing import Optional

from sqlalchemy import Column, ForeignKey, Integer, event
from sqlalchemy.orm import Session, declared_attr, with_loader_criteria

_TENANT_KEY = "organization_id"


class TenantError(RuntimeError):
    """A write would cross organizations, or a tenant row has no organization."""


class TenantMixin:
    @declared_attr
    def organization_id(cls):
        return Column(
            Integer,
            ForeignKey("organizations.id", ondelete="CASCADE"),
            index=True,
            nullable=False,
        )


def set_tenant(session: Session, organization_id: Optional[int]) -> None:
    """Scope all further queries and inserts on this session to one organization."""
    if organization_id is None:
        session.info.pop(_TENANT_KEY, None)
    else:
        session.info[_TENANT_KEY] = organization_id


def get_tenant(session: Session) -> Optional[int]:
    return session.info.get(_TENANT_KEY)


@event.listens_for(Session, "do_orm_execute")
def _scope_statements_to_tenant(state):
    org_id = state.session.info.get(_TENANT_KEY)
    if org_id is None:
        return
    if (state.is_select or state.is_update or state.is_delete) and not (
        state.is_column_load or state.is_relationship_load
    ):
        state.statement = state.statement.options(
            with_loader_criteria(
                TenantMixin,
                lambda cls: cls.organization_id == org_id,
                include_aliases=True,
            )
        )


@event.listens_for(Session, "before_flush")
def _stamp_new_rows_with_tenant(session, flush_context, instances):
    org_id = session.info.get(_TENANT_KEY)
    for obj in session.new:
        if not isinstance(obj, TenantMixin):
            continue
        if obj.organization_id is None:
            if org_id is None:
                raise TenantError(
                    f"{type(obj).__name__} has no organization_id and the session has no tenant."
                )
            obj.organization_id = org_id
        elif org_id is not None and obj.organization_id != org_id:
            raise TenantError(
                f"Refusing to write {type(obj).__name__} into organization "
                f"{obj.organization_id} from a session scoped to {org_id}."
            )
    for obj in session.dirty:
        if isinstance(obj, TenantMixin) and org_id is not None and obj.organization_id != org_id:
            raise TenantError(f"Refusing to move {type(obj).__name__} out of organization {org_id}.")
