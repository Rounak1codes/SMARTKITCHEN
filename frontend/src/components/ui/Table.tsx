import React from 'react';

export const Table = React.forwardRef<HTMLTableElement, React.TableHTMLAttributes<HTMLTableElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <div className="w-full overflow-x-auto rounded-xl border border-[#DEE3DA] bg-white shadow-[0_1px_2px_rgba(18, 32, 26,0.04)]">
    <table ref={ref} className={`w-full text-left text-sm ${className}`} {...props}>
      {children}
    </table>
  </div>
));
Table.displayName = 'Table';

export const TableHeader = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <thead ref={ref} className={`bg-[#F6F8F4] border-b border-[#DEE3DA] text-xs font-semibold text-[#515B52] sticky top-0 z-10 ${className}`} {...props}>
    {children}
  </thead>
));
TableHeader.displayName = 'TableHeader';

export const TableBody = React.forwardRef<HTMLTableSectionElement, React.HTMLAttributes<HTMLTableSectionElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <tbody ref={ref} className={`divide-y divide-[#EDF0EA] ${className}`} {...props}>
    {children}
  </tbody>
));
TableBody.displayName = 'TableBody';

export const TableRow = React.forwardRef<HTMLTableRowElement, React.HTMLAttributes<HTMLTableRowElement>>(({
  className = '',
  children,
  ...props
}, ref) => (
  <tr ref={ref} className={`hover:bg-[#F6F8F4] transition-colors group ${className}`} {...props}>
    {children}
  </tr>
));
TableRow.displayName = 'TableRow';

export interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  align?: 'left' | 'center' | 'right';
}

export const TableHead = React.forwardRef<HTMLTableCellElement, TableHeadProps>(({
  className = '',
  children,
  align = 'left',
  ...props
}, ref) => (
  <th
    ref={ref}
    className={`py-3 px-4 font-semibold select-none ${
      align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left'
    } ${className}`}
    {...props}
  >
    {children}
  </th>
));
TableHead.displayName = 'TableHead';

export interface TableCellProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  align?: 'left' | 'center' | 'right';
  numeric?: boolean;
}

export const TableCell = React.forwardRef<HTMLTableCellElement, TableCellProps>(({
  className = '',
  children,
  align = 'left',
  numeric = false,
  ...props
}, ref) => (
  <td
    ref={ref}
    className={`py-3.5 px-4 text-[#17201B] text-sm ${
      numeric || align === 'right' ? 'text-right tabular-nums' : align === 'center' ? 'text-center' : 'text-left'
    } ${className}`}
    {...props}
  >
    {children}
  </td>
));
TableCell.displayName = 'TableCell';
