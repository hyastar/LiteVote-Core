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
      ip_vote_limit: row.ip_vote_limit as number,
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
    try {
      console.log('📥 [POST /api/admin/polls] 开始创建投票')
      const body = await readBody(event)
      console.log('📦 [POST] readBody 结果:', JSON.stringify(body, null, 2))
      
      console.log('✅ [POST] 开始数据验证')
      if (!body.title || !body.options || body.options.length < 2) {
        console.log('❌ [POST] 数据验证失败:', { title: body.title, optionsCount: body.options?.length })
        throw createError({
          statusCode: 400,
          message: '投票标题和至少2个选项是必需的'
        })
      }
      console.log('✅ [POST] 数据验证通过')

      // 转换 ip_vote_limit
      const ipVoteLimit = Number(body.ip_vote_limit) || 1
      console.log('🔢 [POST] ip_vote_limit:', body.ip_vote_limit, '->', ipVoteLimit)

      // 插入投票主题
      console.log('📤 [POST] 执行 INSERT poll')
      const insertPollResult = await db.execute({
        sql: 'INSERT INTO polls (title, description, chart_type, status, ip_vote_limit) VALUES (?, ?, ?, ?, ?)',
        args: [body.title, body.description || '', body.chart_type || 'pie', body.status || 'active', ipVoteLimit]
      })
      console.log('✅ [POST] INSERT 结果:', insertPollResult)

      const pollId = Number(insertPollResult.lastInsertRowid)
      console.log('🆔 [POST] pollId:', pollId, '类型:', typeof pollId)

      if (!pollId || isNaN(pollId)) {
        throw createError({ statusCode: 500, message: '创建投票失败：无法获取有效的投票 ID' })
      }

      // 插入选项
      for (let index = 0; index < body.options.length; index++) {
        const option = body.options[index]
        await db.execute({
          sql: 'INSERT INTO poll_options (poll_id, label, count, color, display_order) VALUES (?, ?, ?, ?, ?)',
          args: [pollId, option.label, 0, option.color || '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0'), index]
        })
      }

      // 验证 pollId 是否有效
      console.log('🔍 [POST] 验证 pollId:', pollId)
      if (!pollId || isNaN(pollId) || pollId <= 0) {
        console.error('❌ [POST] pollId 验证失败:', pollId)
        throw createError({
          statusCode: 500,
          message: '创建投票失败：无法获取有效的投票 ID'
        })
      }

      // 返回创建的投票
      console.log('🔍 [POST] 查询创建的 poll，id:', pollId)
      const pollResult = await db.execute({
        sql: 'SELECT * FROM polls WHERE id = ?',
        args: [pollId]
      })
      const poll = pollResult.rows[0] as any
      console.log('📊 [POST] poll 查询结果:', poll)
      
      if (!poll) {
        console.error('❌ [POST] 无法查询到创建的投票数据')
        throw createError({
          statusCode: 500,
          message: '创建投票失败：无法查询到创建的投票数据'
        })
      }
      
      console.log('🔍 [POST] 查询 poll_options，poll_id:', pollId)
      const optionsResult = await db.execute({
        sql: `
          SELECT * FROM poll_options 
          WHERE poll_id = ? 
          ORDER BY display_order ASC, id ASC
        `,
        args: [pollId]
      })
      console.log('📊 [POST] options 查询结果，数量:', optionsResult.rows.length)
      const options = optionsResult.rows.map(row => ({
        id: row.id as number,
        poll_id: row.poll_id as number,
        label: row.label as string,
        count: row.count as number,
        color: row.color as string,
        display_order: row.display_order as number
      }))

      const result = {
        id: poll.id as number,
        title: poll.title as string,
        description: poll.description as string,
        chart_type: poll.chart_type as string,
        status: poll.status as string,
        ip_vote_limit: poll.ip_vote_limit as number,
        created_at: poll.created_at as string,
        updated_at: poll.updated_at as string,
        options
      }
      console.log('✅ [POST] 创建投票成功，返回结果:', JSON.stringify(result, null, 2))
      return result
    } catch (error: any) {
      console.error('❌ [POST] 创建投票失败，完整错误:', {
        message: error.message,
        statusCode: error.statusCode,
        stack: error.stack,
        error: error
      })
      throw error
    }
  }

  throw createError({
    statusCode: 405,
    message: 'Method not allowed'
  })
})
