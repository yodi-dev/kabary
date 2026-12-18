import { defineEventHandler } from 'h3'
import { getAuthSchool } from '~/server/utils/crypto'
import { parseAddonsJson } from '~/server/utils/license'

export default defineEventHandler(async (event) => {
  const school = await getAuthSchool(event)
  if (!school) {
    return { school: null }
  }

  return {
    school: {
      ...school,
      addons: parseAddonsJson(school.addons_json)
    }
  }
})
