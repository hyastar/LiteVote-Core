import { createError, readBody, getCookie, setCookie, getRequestIP } from 'h3'
import { randomUUID } from 'node:crypto'
import { useDb } from '../utils/db'

export default defineEventHandler(async (event) => {
  const body = await readBody<{ poll_id?: number | string; option_id?: number | string }>(event)
  
  // 1. 强制类型转换 - 立即转换为数字类型
  const pollId = Number(body.poll_id || 1)
  const optionId = Number(body.option_id)

  // 验证转换后的值是否有效
  if (isNaN(pollId) || isNaN(optionId)) {
    throw createError({ statusCode: 400, message: '无效的 ID 参数' })
  }

  if (!body.option_id) {
    throw createError({ statusCode: 400, message: '选项ID是必需的' })
  }

  // 添加调试日志
  console.log('投票请求 - pollId:', pollId, typeof pollId, 'optionId:', optionId, typeof optionId)

  const db = await useDb()

  // 2. 验证投票和选项是否存在（确保使用数字类型）
  const pollResult = await db.execute({
    sql: 'SELECT * FROM polls WHERE id = ? AND status = ?',
    args: [pollId, 'active']
  })
  const poll = pollResult.rows[0] as any
  if (!poll) {
    throw createError({ 
      statusCode: 404, 
      message: '投票不存在或已结束' 
    })
  }

  const optionResult = await db.execute({
    sql: 'SELECT * FROM poll_options WHERE id = ? AND poll_id = ?',
    args: [optionId, pollId]
  })
  const option = optionResult.rows[0] as any
  if (!option) {
    console.log('选项不存在 - optionId:', optionId, 'pollId:', pollId)
    throw createError({ 
      statusCode: 404, 
      message: '投票选项不存在' 
    })
  }

  // 3. 处理 Cookie 身份标识 (VID)
  let vid = getCookie(event, 'vid')
  
  // 如果没有 VID，生成一个新的并设置 Cookie
  if (!vid) {
    vid = randomUUID()
    setCookie(event, 'vid', vid, {
      httpOnly: true,
      maxAge: 60 * 60 * 24 * 365, // 1 年
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    })
  }

  // 4. 检查该投票是否已经投过票（基于VID和poll_id）
  const vidCheckResult = await db.execute({
    sql: 'SELECT 1 FROM votes WHERE vid = ? AND poll_id = ? LIMIT 1',
    args: [vid, pollId]
  })
  if (vidCheckResult.rows.length > 0) {
    throw createError({ 
      statusCode: 403, 
      message: '您已经投过票了，每人只能投票一次' 
    })
  }

  // 5. 获取用户真实 IP 地址
  const ip = getRequestIP(event, { 
    xForwardedFor: true,
    headers: ['x-forwarded-for', 'x-real-ip', 'cf-connecting-ip']
  }) || '127.0.0.1'

  // 6. 检查 IP 投票频率限制（针对该投票）
  // 从 poll 对象中获取该投票的 IP 限制次数
  const pollIpLimit = Number(poll.ip_vote_limit) || 1
  
  const ipCountResult = await db.execute({
    sql: 'SELECT count(*) as count FROM votes WHERE ip_address = ? AND poll_id = ?',
    args: [ip, pollId]
  })
  const ipCount = (ipCountResult.rows[0]?.count as number) || 0
  
  if (ipCount >= pollIpLimit) {
    throw createError({ 
      statusCode: 403, 
      message: `该 IP 地址投票次数已达上限（${pollIpLimit} 次）` 
    })
  }

  // 7. 执行投票（使用 batch 确保类型正确）
  try {
    console.log('执行投票事务 - Updating option:', optionId, typeof optionId, 'pollId:', pollId, typeof pollId)
    
    // 使用 batch 执行多个 SQL 语句，确保参数类型为数字
    const batchResult = await db.batch([
      {
        sql: 'INSERT INTO votes (poll_id, option_id, ip_address, vid) VALUES (?, ?, ?, ?)',
        args: [pollId, optionId, ip, vid]
      },
      {
        sql: 'UPDATE poll_options SET count = count + 1 WHERE id = ?',
        args: [optionId]
      }
    ], 'write')

    console.log('Batch 执行结果:', JSON.stringify(batchResult, null, 2))

    // 验证更新是否成功 - 检查更新后的选项计数
    const verifyResult = await db.execute({
      sql: 'SELECT count FROM poll_options WHERE id = ?',
      args: [optionId]
    })
    
    const updatedCount = verifyResult.rows[0]?.count as number
    console.log('更新后的选项计数:', updatedCount, '原计数:', option.count)

    // 如果计数没有增加，说明更新失败
    if (updatedCount === undefined || updatedCount <= (option.count as number)) {
      console.error('警告：选项计数未正确更新', {
        optionId,
        expectedCount: (option.count as number) + 1,
        actualCount: updatedCount
      })
      throw createError({ 
        statusCode: 500, 
        message: '投票更新失败，请稍后重试' 
      })
    }

    return { 
      success: true,
      message: '投票成功',
      vid: vid.substring(0, 8) + '...', // 返回部分 VID 用于调试（可选）
      optionId,
      pollId
    }
  } catch (error) {
    console.error('投票事务执行失败:', error)
    console.error('错误详情:', {
      pollId,
      optionId,
      error: error instanceof Error ? error.message : String(error)
    })
    throw createError({ 
      statusCode: 500, 
      message: '投票失败，请稍后重试' 
    })
  }
})
