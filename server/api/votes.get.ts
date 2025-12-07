import { getQuery } from 'h3'
import { useDb } from '../utils/db'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const pollId = query.poll_id ? parseInt(query.poll_id as string) : 1
  
  const db = await useDb()
  
  // 获取指定投票的选项和票数
  const result = await db.execute({
    sql: `
      SELECT id, label, count, color 
      FROM poll_options 
      WHERE poll_id = ? 
      ORDER BY display_order ASC, id ASC
    `,
    args: [pollId]
  })
  
  const items = result.rows.map(row => ({
    id: row.id as number,
    label: row.label as string,
    count: row.count as number,
    color: row.color as string
  }))
  
  return { items }
})
