// Signs up the next mock student on the running development server, so you can
// watch them appear in Students Overview. The real Student Portal is not involved.
const address = `http://127.0.0.1:${Number(process.env.PORT) || 8787}/api/v1/demo/signup`
const response = await fetch(address, { method: 'POST' }).catch(() => null)
if (!response) console.error('The server is not running. Start it with: npm run dev')
else if (response.status === 404) console.error('Sign-ups can be simulated only on the development server.')
else {
  const body = (await response.json()) as { code?: string; name?: string; error?: string }
  console.log(body.error ?? `${body.name} (${body.code}) signed up.`)
}
