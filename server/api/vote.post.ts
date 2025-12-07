import { createError, readBody, getCookie, setCookie, getRequestIP } from 'h3'
import { randomUUID } from 'node:crypto'
import { useDb } from '../utils/db'

// IP 投票次数限制阈值（可以从环境变量读取）
const IP_LIMIT = parseInt(process.env.IP_VOTE_LIMIT || '5', 10)

export default defineEventHandler(async (event) => {
  const body = await readBody<{ poll_id?: number; option_id?: number }>(event)
  const pollId = body.poll_id || 1
  const optionId = body.option_id

  if (!optionId) {
    throw createError({ statusCode: 400, message: '选项ID是必需的' })
  }

  const db = await useDb()

  // 1. 验证投票和选项是否存在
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
    throw createError({ 
      statusCode: 404, 
      message: '投票选项不存在' 
    })
  }

  // 2. 处理 Cookie 身份标识 (VID)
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

  // 3. 检查该投票是否已经投过票（基于VID和poll_id）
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

  // 4. 获取用户真实 IP 地址
  const ip = getRequestIP(event, { 
    xForwardedFor: true,
    headers: ['x-forwarded-for', 'x-real-ip', 'cf-connecting-ip']
  }) || '127.0.0.1'

  // 5. 检查 IP 投票频率限制（针对该投票）
  const ipCountResult = await db.execute({
    sql: 'SELECT count(*) as count FROM votes WHERE ip_address = ? AND poll_id = ?',
    args: [ip, pollId]
  })
  const ipCount = (ipCountResult.rows[0]?.count as number) || 0
  
  if (ipCount >= IP_LIMIT) {
    throw createError({ 
      statusCode: 403, 
      message: `该 IP 地址投票次数已达上限（${IP_LIMIT} 次）` 
    })
  }

  // 6. 执行投票（使用事务确保数据一致性）
  try {
    await db.transaction(async (tx) => {
      // 插入投票记录
      await tx.execute({
        sql: 'INSERT INTO votes (poll_id, option_id, ip_address, vid) VALUES (?, ?, ?, ?)',
        args: [pollId, optionId, ip, vid]
      })
      
      // 更新选项票数
      await tx.execute({
        sql: 'UPDATE poll_options SET count = count + 1 WHERE id = ?',
        args: [optionId]
      })
    })

    return { 
      success: true,
      message: '投票成功',
      vid: vid.substring(0, 8) + '...' // 返回部分 VID 用于调试（可选）
    }
  } catch (error) {
    console.error('投票事务执行失败:', error)
    throw createError({ 
      statusCode: 500, 
      message: '投票失败，请稍后重试' 
    })
  }
})
