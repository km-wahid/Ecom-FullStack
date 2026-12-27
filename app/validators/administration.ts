import vine from '@vinejs/vine'
const id = () => vine.number().withoutDecimals().min(1).max(2147483647)
const text = (max: number) => vine.string().trim().minLength(1).maxLength(max)
const email = () => text(254).toLowerCase().email()
export const staffCreateValidator = vine.create({
  fullName: text(120),
  email: email(),
  password: vine.string().minLength(12).maxLength(128).meta({ writeOnly: true }),
})
export const staffUpdateValidator = vine.create({
  params: vine.object({ id: id() }),
  fullName: text(120).optional(),
  status: vine.enum(['active', 'suspended']).optional(),
  isSuperAdmin: vine.boolean().optional(),
})
export const roleCreateValidator = vine.create({
  name: text(120),
  slug: text(120)
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  description: text(1000).nullable().optional(),
})
export const roleUpdateValidator = vine.create({
  params: vine.object({ id: id() }),
  name: text(120).optional(),
  description: text(1000).nullable().optional(),
})
export const staffRolesValidator = vine.create({
  params: vine.object({ id: id() }),
  roleIds: vine.array(id()).maxLength(20).distinct(),
})
export const rolePermissionsValidator = vine.create({
  params: vine.object({ id: id() }),
  permissionIds: vine.array(id()).maxLength(100).distinct(),
})
