import { createError, readBody } from 'h3'
import { useDb } from '../../../utils/db'

export default defineEventHandler(async (event) => {
  const id = getRouterParam(event, 'id')
  if (!id) {
    throw createError({
      statusCode: 400,
      message: '投票ID是必需的'
    })
  }

  const pollId = parseInt(id)
  const db = await useDb()

  // GET - 获取单个投票详情
  if (event.method === 'GET') {
    const pollResult = await db.execute({
      sql: 'SELECT * FROM polls WHERE id = ?',
      args: [pollId]
    })
    const poll = pollResult.rows[0] as any
    
    if (!poll) {
      throw createError({
        statusCode: 404,
        message: '投票不存在'
      })
    }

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

  // PUT - 更新投票
  if (event.method === 'PUT') {
    const body = await readBody(event)
    
    // 检查投票是否存在
    const existingPollResult = await db.execute({
      sql: 'SELECT * FROM polls WHERE id = ?',
      args: [pollId]
    })
    const existingPoll = existingPollResult.rows[0] as any
    if (!existingPoll) {
      throw createError({
        statusCode: 404,
        message: '投票不存在'
      })
    }

    if (!body.title || !body.options || body.options.length < 2) {
      throw createError({
        statusCode: 400,
        message: '投票标题和至少2个选项是必需的'
      })
    }

    // 使用事务更新投票
    await db.transaction(async (tx) => {
      // 在删除前先获取现有选项的票数（用于保留）
      const existingOptionsResult = await tx.execute({
        sql: 'SELECT id, count FROM poll_options WHERE poll_id = ?',
        args: [pollId]
      })
      const existingOptionsMap = new Map<number, number>()
      for (const row of existingOptionsResult.rows) {
        existingOptionsMap.set(row.id as number, row.count as number)
      }

      // 更新投票主题
      await tx.execute({
        sql: `
          UPDATE polls 
          SET title = ?, description = ?, chart_type = ?, status = ?, updated_at = CURRENT_TIMESTAMP
          WHERE id = ?
        `,
        args: [
          body.title,
          body.description || '',
          body.chart_type || 'pie',
          body.status || 'active',
          pollId
        ]
      })

      // 删除旧选项
      await tx.execute({
        sql: 'DELETE FROM poll_options WHERE poll_id = ?',
        args: [pollId]
      })

      // 插入新选项
      for (let index = 0; index < body.options.length; index++) {
        const option = body.options[index]
        
        // 保留现有票数（如果选项ID匹配）
        let count = option.count || 0
        if (option.id && existingOptionsMap.has(option.id)) {
          count = existingOptionsMap.get(option.id)!
        }
        
        await tx.execute({
          sql: `
            INSERT INTO poll_options (poll_id, label, count, color, display_order) 
            VALUES (?, ?, ?, ?, ?)
          `,
          args: [
            pollId,
            option.label,
            count,
            option.color || `#${Math.floor(Math.random()*16777215).toString(16)}`,
            index
          ]
        })
      }
    })

    // 返回更新后的投票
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

  // DELETE - 删除投票
  if (event.method === 'DELETE') {
    // 检查投票是否存在
    const existingPollResult = await db.execute({
      sql: 'SELECT * FROM polls WHERE id = ?',
      args: [pollId]
    })
    const existingPoll = existingPollResult.rows[0] as any
    if (!existingPoll) {
      throw createError({
        statusCode: 404,
        message: '投票不存在'
      })
    }

    // 级联删除（选项和投票记录会自动删除）
    await db.execute({
      sql: 'DELETE FROM polls WHERE id = ?',
      args: [pollId]
    })

    return { success: true, message: '投票已删除' }
  }

  throw createError({
    statusCode: 405,
    message: 'Method not allowed'
  })
})
