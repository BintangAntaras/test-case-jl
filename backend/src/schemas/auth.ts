import { type Static, Type } from 'typebox'

export const CredentialsSchema = Type.Object({
  email: Type.String({ format: 'email', minLength: 3 }),
  password: Type.String({ minLength: 8 }),
})
export type Credentials = Static<typeof CredentialsSchema>

export const PublicUserSchema = Type.Object({
  id: Type.Integer(),
  email: Type.String(),
  role: Type.Union([Type.Literal('admin'), Type.Literal('user')]),
})

export const AuthResponseSchema = Type.Object({
  token: Type.String(),
  user: PublicUserSchema,
})
