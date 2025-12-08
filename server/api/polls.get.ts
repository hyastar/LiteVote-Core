import { useDb } from '../utils/db'

export default defineEventHandler(async (event) => {
  const db = await useDb()

  // 查询所有活跃的投票
  const pollsResult = await db.execute({
    sql: "SELECT * FROM polls WHERE status = 'active' ORDER BY created_at DESC",
    args: []
  })
  
  const polls = pollsResult.rows.map(row => ({
    id: row.id as number,
    title: row.title as string,
    description: row.description as string,
    chart_type: row.chart_type as string,
    status: row.status as string,
    ip_vote_limit: row.ip_vote_limit as number,
    created_at: row.created_at as string,
    updated_at: row.updated_at as string
  }))
  
  return polls
})

