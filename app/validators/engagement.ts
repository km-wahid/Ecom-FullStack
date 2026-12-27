import vine from '@vinejs/vine'
const id = () => vine.number().withoutDecimals().min(1).max(2147483647)
const text = (max: number) => vine.string().trim().minLength(1).maxLength(max)
const pagination = () => ({ page: id().max(100000).optional(), perPage: id().max(100).optional() })
export const reviewListValidator = vine.create({
  ...pagination(),
  rating: id().max(5).optional(),
  sort: vine.enum(['newest', 'highest', 'lowest']).optional(),
  params: vine.object({
    slug: text(220)
      .toLowerCase()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  }),
})
export const reviewCreateValidator = vine.create({
  orderItemId: id(),
  rating: id().max(5),
  body: text(5000),
})
export const reviewUpdateValidator = vine.create({
  params: vine.object({ id: id() }),
  rating: id().max(5).optional(),
  body: text(5000).optional(),
})
export const reviewModerationValidator = vine.create({
  params: vine.object({ id: id() }),
  status: vine.enum(['approved', 'rejected']),
  note: text(1000),
})
export const reviewReportValidator = vine.create({
  params: vine.object({ id: id() }),
  reason: text(1000),
})
export const reportDecisionValidator = vine.create({
  params: vine.object({ id: id() }),
  status: vine.enum(['resolved', 'dismissed']),
  note: text(1000),
})
export const moderationListValidator = vine.create({
  ...pagination(),
  status: vine.enum(['pending', 'approved', 'rejected']).optional(),
})
export const reportListValidator = vine.create({
  ...pagination(),
  status: vine.enum(['pending', 'resolved', 'dismissed']).optional(),
})
const contact = () =>
  vine.object({
    name: text(120),
    email: text(254).toLowerCase().email(),
    phone: text(20)
      .regex(/^\+8801[3-9]\d{8}$/)
      .optional(),
  })
export const ticketCreateValidator = vine.create({
  subject: text(200),
  body: text(10000),
  orderId: id().optional(),
  orderAccessCredential: vine
    .string()
    .minLength(32)
    .maxLength(256)
    .optional()
    .meta({ writeOnly: true }),
  contact: contact().optional(),
})
export const ticketListValidator = vine.create({
  ...pagination(),
  status: vine.enum(['open', 'in_progress', 'closed']).optional(),
})
export const ticketIdValidator = vine.create({
  params: vine.object({ publicId: vine.string().uuid() }),
})
export const supportMessageValidator = vine.create({
  params: vine.object({ publicId: vine.string().uuid() }),
  body: text(10000),
})
export const adminSupportMessageValidator = vine.create({
  params: vine.object({ publicId: vine.string().uuid() }),
  body: text(10000),
  isInternal: vine.boolean().optional(),
})
export const ticketUpdateValidator = vine.create({
  params: vine.object({ publicId: vine.string().uuid() }),
  status: vine.enum(['open', 'in_progress', 'closed']).optional(),
  assignedTo: id().nullable().optional(),
})
export const ticketMessagesValidator = vine.create({
  ...pagination(),
  params: vine.object({ publicId: vine.string().uuid() }),
})
export const guestTicketHeadersValidator = vine.create({
  headers: vine.object({
    'x-ticket-token': vine
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
  }),
})
