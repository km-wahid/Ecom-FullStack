import { Exception } from '@adonisjs/core/exceptions'

export default class AppException extends Exception {
  constructor(code: string, message: string, status = 409) {
    super(message, { code, status })
  }
}
