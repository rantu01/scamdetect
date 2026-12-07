export function getUserDisplayName(user) {
  const name = typeof user?.name === 'string' ? user.name.trim() : '';
  return name && name !== '{user.name}' ? name : user?.email || 'Member';
}
