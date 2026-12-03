import serverless from 'serverless-http'
import { createApp } from '../server/dist/app.js'
import { prepareApi } from '../server/dist/bootstrap.js'

let handler: ReturnType<typeof serverless> | null = null
let ready = false

export default async function vercelEntry(
  req: Parameters<ReturnType<typeof serverless>>[0],
  res: Parameters<ReturnType<typeof serverless>>[1],
) {
  if (!ready) {
    await prepareApi()
    handler = serverless(createApp())
    ready = true
  }
  return handler!(req, res)
}