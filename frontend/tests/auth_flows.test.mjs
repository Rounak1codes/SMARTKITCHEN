import test from 'node:test';
import assert from 'node:assert/strict';

// ---------------------------------------------------------------------------
// 1. Password Strength and Validation Tests
// ---------------------------------------------------------------------------
function validatePassword(password, confirmPassword) {
  const criteria = {
    minLen: password.length >= 10,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumberOrSpecial: /[^A-Za-z]/.test(password),
  };
  const score = Object.values(criteria).filter(Boolean).length;
  const matches = password === confirmPassword && password.length > 0;
  return { criteria, score, isValid: score === 4 && matches };
}

test('Password validation requires minimum 10 characters', () => {
  const shortPass = validatePassword('Short1!', 'Short1!');
  assert.equal(shortPass.criteria.minLen, false);
  assert.equal(shortPass.isValid, false);

  const longPass = validatePassword('ValidLength10#', 'ValidLength10#');
  assert.equal(longPass.criteria.minLen, true);
  assert.equal(longPass.isValid, true);
});

test('Password validation enforces complexity (upper, lower, number/special)', () => {
  const noUpper = validatePassword('lowercase12345!', 'lowercase12345!');
  assert.equal(noUpper.criteria.hasUpper, false);
  assert.equal(noUpper.isValid, false);

  const noLower = validatePassword('UPPERCASE12345!', 'UPPERCASE12345!');
  assert.equal(noLower.criteria.hasLower, false);
  assert.equal(noLower.isValid, false);

  const noSpecialOrNum = validatePassword('AllLettersOnlyHere', 'AllLettersOnlyHere');
  assert.equal(noSpecialOrNum.criteria.hasNumberOrSpecial, false);
  assert.equal(noSpecialOrNum.isValid, false);

  const strong = validatePassword('ComplexPass#2026', 'ComplexPass#2026');
  assert.equal(strong.score, 4);
  assert.equal(strong.isValid, true);
});

test('Password confirmation rejects mismatches', () => {
  const mismatch = validatePassword('ComplexPass#2026', 'DifferentPass#2026');
  assert.equal(mismatch.isValid, false);
});

// ---------------------------------------------------------------------------
// 2. Signup Role and Invite Code Requirement Tests
// ---------------------------------------------------------------------------
function validateSignupForm(fields) {
  const { name, email, password, confirmPassword, role, inviteCode } = fields;
  const errors = [];

  if (!name || !name.trim()) errors.push('Name is required');
  if (!email || !email.includes('@')) errors.push('Valid email is required');

  const passCheck = validatePassword(password || '', confirmPassword || '');
  if (!passCheck.isValid) errors.push('Password does not meet requirements');

  if (role === 'administrator' && (!inviteCode || !inviteCode.trim())) {
    errors.push('Administrator invite code is required');
  }

  return { isValid: errors.length === 0, errors };
}

test('Store Operator and Kitchen Manager signup do not require invite code', () => {
  const operatorResult = validateSignupForm({
    name: 'Operator Raju',
    email: 'raju@kitcheniq.edu',
    password: 'ValidPassword#2026',
    confirmPassword: 'ValidPassword#2026',
    role: 'store_operator',
  });
  assert.equal(operatorResult.isValid, true);

  const managerResult = validateSignupForm({
    name: 'Manager Priya',
    email: 'priya@kitcheniq.edu',
    password: 'ValidPassword#2026',
    confirmPassword: 'ValidPassword#2026',
    role: 'kitchen_manager',
  });
  assert.equal(managerResult.isValid, true);
});

test('Administrator signup strictly requires invite code', () => {
  const adminWithoutInvite = validateSignupForm({
    name: 'Admin Bob',
    email: 'bob@kitcheniq.edu',
    password: 'ValidPassword#2026',
    confirmPassword: 'ValidPassword#2026',
    role: 'administrator',
    inviteCode: '',
  });
  assert.equal(adminWithoutInvite.isValid, false);
  assert.ok(adminWithoutInvite.errors.includes('Administrator invite code is required'));

  const adminWithInvite = validateSignupForm({
    name: 'Admin Bob',
    email: 'bob@kitcheniq.edu',
    password: 'ValidPassword#2026',
    confirmPassword: 'ValidPassword#2026',
    role: 'administrator',
    inviteCode: 'KTIQ-ADMIN-2026-XYZ',
  });
  assert.equal(adminWithInvite.isValid, true);
});

// ---------------------------------------------------------------------------
// 3. Post-Login Redirect by Role Tests
// ---------------------------------------------------------------------------
function getPostLoginRedirect(role, requestedRedirect) {
  if (requestedRedirect && requestedRedirect.startsWith('/app/')) {
    return requestedRedirect;
  }
  if (role === 'store_operator') {
    return '/app/station';
  }
  return '/app/dashboard';
}

test('Post-login redirects store_operator to simplified station home', () => {
  const target = getPostLoginRedirect('store_operator');
  assert.equal(target, '/app/station');
});

test('Post-login redirects kitchen_manager and administrator to dashboard', () => {
  assert.equal(getPostLoginRedirect('kitchen_manager'), '/app/dashboard');
  assert.equal(getPostLoginRedirect('administrator'), '/app/dashboard');
});

test('Post-login preserves valid requested return URL', () => {
  assert.equal(getPostLoginRedirect('store_operator', '/app/fefo'), '/app/fefo');
  assert.equal(getPostLoginRedirect('kitchen_manager', '/app/menu'), '/app/menu');
  // Disallows open redirects outside /app/
  assert.equal(getPostLoginRedirect('store_operator', 'https://evil.com'), '/app/station');
});

// ---------------------------------------------------------------------------
// 4. Route Guard & Authorization Matrix Tests
// ---------------------------------------------------------------------------
const ROUTE_PERMISSIONS = {
  '/app/station': ['store_operator', 'administrator', 'kitchen_manager'],
  '/app/inventory': ['store_operator', 'kitchen_manager', 'administrator'],
  '/app/fefo': ['store_operator', 'kitchen_manager', 'administrator'],
  '/app/consumption': ['store_operator', 'kitchen_manager', 'administrator'],
  '/app/wastage': ['store_operator', 'kitchen_manager', 'administrator'],
  '/app/expiry': ['store_operator', 'kitchen_manager', 'administrator'],
  '/app/dashboard': ['kitchen_manager', 'administrator'],
  '/app/menu': ['kitchen_manager', 'administrator'],
  '/app/forecasts': ['kitchen_manager', 'administrator'],
  '/app/reorders': ['kitchen_manager', 'administrator'],
  '/app/reports': ['kitchen_manager', 'administrator'],
  '/app/impact': ['administrator'],
  '/app/settings': ['administrator'],
};

function canAccessRoute(role, path) {
  const allowed = ROUTE_PERMISSIONS[path];
  if (!allowed) return false;
  return allowed.includes(role);
}

test('Route Guard Matrix: store_operator has access to operational routes only', () => {
  assert.equal(canAccessRoute('store_operator', '/app/station'), true);
  assert.equal(canAccessRoute('store_operator', '/app/inventory'), true);
  assert.equal(canAccessRoute('store_operator', '/app/fefo'), true);
  assert.equal(canAccessRoute('store_operator', '/app/consumption'), true);
  assert.equal(canAccessRoute('store_operator', '/app/wastage'), true);
  assert.equal(canAccessRoute('store_operator', '/app/expiry'), true);

  // Store operator blocked from manager and admin routes
  assert.equal(canAccessRoute('store_operator', '/app/dashboard'), false);
  assert.equal(canAccessRoute('store_operator', '/app/menu'), false);
  assert.equal(canAccessRoute('store_operator', '/app/forecasts'), false);
  assert.equal(canAccessRoute('store_operator', '/app/reorders'), false);
  assert.equal(canAccessRoute('store_operator', '/app/reports'), false);
  assert.equal(canAccessRoute('store_operator', '/app/settings'), false);
});

test('Route Guard Matrix: kitchen_manager has access to operations & planning, blocked from admin settings', () => {
  assert.equal(canAccessRoute('kitchen_manager', '/app/dashboard'), true);
  assert.equal(canAccessRoute('kitchen_manager', '/app/menu'), true);
  assert.equal(canAccessRoute('kitchen_manager', '/app/forecasts'), true);
  assert.equal(canAccessRoute('kitchen_manager', '/app/reorders'), true);
  assert.equal(canAccessRoute('kitchen_manager', '/app/reports'), true);
  assert.equal(canAccessRoute('kitchen_manager', '/app/inventory'), true);

  // Kitchen manager blocked from evaluation targets & settings
  assert.equal(canAccessRoute('kitchen_manager', '/app/impact'), false);
  assert.equal(canAccessRoute('kitchen_manager', '/app/settings'), false);
});

test('Route Guard Matrix: administrator has full access across all sections', () => {
  Object.keys(ROUTE_PERMISSIONS).forEach((path) => {
    assert.equal(canAccessRoute('administrator', path), true, `Admin should access ${path}`);
  });
});

// ---------------------------------------------------------------------------
// 5. Session Expiry & 401 Event Simulation Test
// ---------------------------------------------------------------------------
test('Session Expiry Event resets auth session and triggers login notification', () => {
  let sessionState = { isAuthenticated: true, user: { name: 'Staff' }, notice: null };

  function handleSessionExpired() {
    sessionState.isAuthenticated = false;
    sessionState.user = null;
    sessionState.notice = 'Your session expired. Please sign in again.';
  }

  // Simulate 401 event trigger
  handleSessionExpired();

  assert.equal(sessionState.isAuthenticated, false);
  assert.equal(sessionState.user, null);
  assert.equal(sessionState.notice, 'Your session expired. Please sign in again.');
});

