/** An expected failure. The message is safe to show to the person using the app. */
export class HttpError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export type StudentErrorCode = 'signed_out' | 'wrong_details' | 'locked' | 'too_many' | 'not_available' | 'no_speech' | 'not_heard' | 'bad_audio' | 'not_found' | 'conflict'
/** For the student routes. The Student Portal says its own words for the code, in the student's language. */
export class StudentError extends HttpError {
  code: StudentErrorCode
  constructor(status: number, code: StudentErrorCode, message: string) {
    super(status, message)
    this.code = code
  }
}
