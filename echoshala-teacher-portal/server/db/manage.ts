// npm run db:migrate, npm run db:seed
import { env, open } from '../config.ts'
import { DEMO_PASSWORD, seed } from '../data/seed.ts'
import { migrate } from './migrate.ts'

const command = process.argv[2]
const { db, identity, hosted } = await open()
try {
  const applied = await migrate(db)
  console.log(applied.length ? `Applied: ${applied.join(', ')}` : 'The database is up to date.')
  if (command === 'seed') {
    if (hosted && !env.TEACHER_PASSWORD) throw new Error('Set TEACHER_PASSWORD, and TEACHER_EMAIL if password reset emails should arrive.')
    const added = await seed(db, identity, { email: env.TEACHER_EMAIL || undefined, password: env.TEACHER_PASSWORD || DEMO_PASSWORD })
    console.log(added ? 'Added one teacher and the demonstration data.' : 'There is already a teacher, so nothing was added.')
  }
} finally {
  await db.close()
}
