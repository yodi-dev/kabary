import { defineEventHandler } from 'h3'
import { getAuthSchool } from '~/server/utils/crypto'

export default defineEventHandler(async (event) => {
  const school = await getAuthSchool(event)
  return { school }
})
