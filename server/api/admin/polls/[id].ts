import { createError, readBody } from 'h3'
import { useDb } from '../../../utils/db'

console.log('🔧 [POLLS ID API] 文件已加载')

export default defineEventHandler(async (event) => {
  console.log('📍 [POLLS ID API] 收到请求，method:', event.method)
  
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
      ip_vote_limit: poll.ip_vote_limit as number,
      created_at: poll.created_at as string,
      updated_at: poll.updated_at as string,
      options
    }
  }

  // PUT - 更新投票
  if (event.method === 'PUT') {
    console.log('✏️ [PUT] 进入 PUT 方法处理')
    try {
      console.log('📥 [PUT /api/admin/polls/:id] 开始更新投票，pollId:', pollId)
      const body = await readBody(event)
      console.log('📦 [PUT] readBody 结果:', JSON.stringify(body, null, 2))
      console.log('🆔 [PUT] pollId:', pollId, typeof pollId)
      
      // 详细检查 ip_vote_limit
      console.log('🔍 [PUT] ip_vote_limit 原始值:', body.ip_vote_limit, '类型:', typeof body.ip_vote_limit)
      const convertedIpVoteLimit = Number(body.ip_vote_limit) || 1
      console.log('🔄 [PUT] ip_vote_limit 转换后:', convertedIpVoteLimit, '类型:', typeof convertedIpVoteLimit)
      
      // 检查投票是否存在
      console.log('🔍 [PUT] 查询现有 poll，id:', pollId)
      const existingPollResult = await db.execute({
        sql: 'SELECT * FROM polls WHERE id = ?',
        args: [pollId]
      })
      const existingPoll = existingPollResult.rows[0] as any
      console.log('📊 [PUT] 现有 poll 查询结果:', existingPoll)
      
      if (!existingPoll) {
        console.error('❌ [PUT] 投票不存在，id:', pollId)
        throw createError({
          statusCode: 404,
          message: '投票不存在'
        })
      }

      console.log('✅ [PUT] 开始数据验证')
      if (!body.title || !body.options || body.options.length < 2) {
        console.log('❌ [PUT] 数据验证失败:', { title: body.title, optionsCount: body.options?.length })
        throw createError({
          statusCode: 400,
          message: '投票标题和至少2个选项是必需的'
        })
      }
      console.log('✅ [PUT] 数据验证通过')

      // 计算 ip_vote_limit
      const ipVoteLimit = Number(body.ip_vote_limit) || 1
      console.log('🔢 [PUT] ip_vote_limit 最终值:', ipVoteLimit, '类型:', typeof ipVoteLimit)

      // 获取现有选项的票数（用于保留）
      console.log('🔍 [PUT] 查询现有选项的票数')
      const existingOptionsResult = await db.execute({
        sql: 'SELECT id, count FROM poll_options WHERE poll_id = ?',
        args: [pollId]
      })
      console.log('📊 [PUT] 现有选项:', existingOptionsResult.rows)
      const existingOptionsMap = new Map<number, number>()
      for (const row of existingOptionsResult.rows) {
        existingOptionsMap.set(row.id as number, row.count as number)
      }
      console.log('📊 [PUT] 现有选项映射:', Array.from(existingOptionsMap.entries()))

      // 更新投票主题（不使用事务）
      const updateArgs = [
        body.title,
        body.description || '',
        body.chart_type || 'pie',
        body.status || 'active',
        ipVoteLimit,
        pollId
      ]
      console.log('📤 [PUT] 执行 UPDATE，args:', updateArgs)
      console.log('🎯 [PUT] args[4] (ip_vote_limit 位置):', updateArgs[4], '类型:', typeof updateArgs[4])
      
      const updateResult = await db.execute({
        sql: 'UPDATE polls SET title = ?, description = ?, chart_type = ?, status = ?, ip_vote_limit = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
        args: updateArgs
      })
      console.log('✅ [PUT] UPDATE 结果:', JSON.stringify(updateResult, null, 2))
      console.log('📊 [PUT] rowsAffected:', updateResult.rowsAffected)

      // 删除旧选项
      console.log('🗑️ [PUT] 删除旧选项，poll_id:', pollId)
      await db.execute({
        sql: 'DELETE FROM poll_options WHERE poll_id = ?',
        args: [pollId]
      })
      console.log('✅ [PUT] 旧选项删除完成')

      // 插入新选项
      console.log('📝 [PUT] 开始插入新选项，共', body.options.length, '个')
      for (let index = 0; index < body.options.length; index++) {
        const option = body.options[index]
        
        // 保留现有票数（如果选项ID匹配）
        let count = option.count || 0
        if (option.id && existingOptionsMap.has(option.id)) {
          count = existingOptionsMap.get(option.id)!
          console.log(`📊 [PUT] 选项 ${index + 1} 保留票数:`, count, 'from option.id:', option.id)
        }
        
        const color = option.color || `#${Math.floor(Math.random()*16777215).toString(16).padStart(6, '0')}`
        console.log(`📝 [PUT] 插入选项 ${index + 1}/${body.options.length}:`, {
          pollId,
          label: option.label,
          count,
          color,
          display_order: index
        })
        
        await db.execute({
          sql: 'INSERT INTO poll_options (poll_id, label, count, color, display_order) VALUES (?, ?, ?, ?, ?)',
          args: [pollId, option.label, count, color, index]
        })
        console.log(`✅ [PUT] 选项 ${index + 1} 插入完成`)
      }
      console.log('✅ [PUT] 所有新选项插入完成')

      // 返回更新后的投票
      console.log('🔍 [PUT] 查询更新后的 poll，id:', pollId)
      
      // 先单独验证 ip_vote_limit
      console.log('🔍 [PUT] 单独验证 ip_vote_limit')
      const ipLimitCheckResult = await db.execute({
        sql: 'SELECT ip_vote_limit FROM polls WHERE id = ?',
        args: [pollId]
      })
      const savedIpVoteLimit = ipLimitCheckResult.rows[0]?.ip_vote_limit
      console.log('📊 [PUT] 数据库中保存的 ip_vote_limit:', savedIpVoteLimit, '类型:', typeof savedIpVoteLimit)
      
      const pollResult = await db.execute({
        sql: 'SELECT * FROM polls WHERE id = ?',
        args: [pollId]
      })
      const poll = pollResult.rows[0] as any
      console.log('📊 [PUT] poll 完整查询结果:', poll)
      console.log('📊 [PUT] poll.ip_vote_limit:', poll.ip_vote_limit, '类型:', typeof poll.ip_vote_limit)
      
      console.log('🔍 [PUT] 查询 poll_options，poll_id:', pollId)
      const optionsResult = await db.execute({
        sql: `
          SELECT * FROM poll_options 
          WHERE poll_id = ? 
          ORDER BY display_order ASC, id ASC
        `,
        args: [pollId]
      })
      console.log('📊 [PUT] options 查询结果，数量:', optionsResult.rows.length)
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
      console.log('✅ [PUT] 更新投票成功，返回结果:', JSON.stringify(result, null, 2))
      return result
    } catch (error: any) {
      console.error('❌ [PUT] 更新投票失败，完整错误:', {
        message: error.message,
        statusCode: error.statusCode,
        stack: error.stack,
        error: error
      })
      throw error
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
