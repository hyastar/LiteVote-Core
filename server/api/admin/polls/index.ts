import { createError, readBody } from 'h3'
import { useDb } from '../../../utils/db'

export default defineEventHandler(async (event) => {
  const db = await useDb()

  // GET - 获取所有投票
  if (event.method === 'GET') {
    const pollsResult = await db.execute({
      sql: 'SELECT * FROM polls ORDER BY created_at DESC',
      args: []
    })
    
    const polls = pollsResult.rows.map(row => ({
      id: row.id as number,
      title: row.title as string,
      description: row.description as string,
      chart_type: row.chart_type as string,
      status: row.status as string,
      created_at: row.created_at as string,
      updated_at: row.updated_at as string
    }))
    
    // 为每个投票获取选项
    const pollsWithOptions = await Promise.all(
      polls.map(async (poll) => {
        const optionsResult = await db.execute({
          sql: `
            SELECT * FROM poll_options 
            WHERE poll_id = ? 
            ORDER BY display_order ASC, id ASC
          `,
          args: [poll.id]
        })
        
        const options = optionsResult.rows.map(row => ({
          id: row.id as number,
          poll_id: row.poll_id as number,
          label: row.label as string,
          count: row.count as number,
          color: row.color as string,
          display_order: row.display_order as number
        }))
        
        return {
          ...poll,
          options
        }
      })
    )
    
    return pollsWithOptions
  }

  // POST - 创建新投票
  if (event.method === 'POST') {
    const body = await readBody(event)
    
    if (!body.title || !body.options || body.options.length < 2) {
      throw createError({
        statusCode: 400,
        message: '投票标题和至少2个选项是必需的'
      })
    }

    // 使用事务创建投票和选项
    const pollId = await db.transaction(async (tx) => {
      // 插入投票主题
      const pollResult = await tx.execute({
        sql: `
          INSERT INTO polls (title, description, chart_type, status) 
          VALUES (?, ?, ?, ?)
        `,
        args: [
          body.title,
          body.description || '',
          body.chart_type || 'pie',
          body.status || 'active'
        ]
      })
      const pollId = Number(pollResult.lastInsertRowid)

      // 插入投票选项
      for (let index = 0; index < body.options.length; index++) {
        const option = body.options[index]
        await tx.execute({
          sql: `
            INSERT INTO poll_options (poll_id, label, count, color, display_order) 
            VALUES (?, ?, ?, ?, ?)
          `,
          args: [
            pollId,
            option.label,
            0,
            option.color || `#${Math.floor(Math.random()*16777215).toString(16)}`,
            index
          ]
        })
      }

      return pollId
    })

    // 返回创建的投票
    const pollResult = await db.execute({
      sql: 'SELECT * FROM polls WHERE id = ?',
      args: [pollId]
    })
    const poll = pollResult.rows[0] as any
    
    const optionsResult = await db.execute({
      sql: `
        SELECT * FROM poll_options 
        WHERE poll_id = ? 
        ORDER BY display_order ASC, id ASC
      `,
      args: [pollId]
    })
    const options = optionsResult.rows.map(row => ({
      id: row.id as number,
      poll_id: row.poll_id as number,
      label: row.label as string,
      count: row.count as number,
      color: row.color as string,
      display_order: row.display_order as number
    }))

    return {
      id: poll.id as number,
      title: poll.title as string,
      description: poll.description as string,
      chart_type: poll.chart_type as string,
      status: poll.status as string,
      created_at: poll.created_at as string,
      updated_at: poll.updated_at as string,
      options
    }
  }

  throw createError({
    statusCode: 405,
    message: 'Method not allowed'
  })
})
