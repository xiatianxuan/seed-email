/*
 * Copyright (C) 2026 xiatianxuan
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as
 * published by the Free Software Foundation, either version 3 of the
 * License, or (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <https://www.gnu.org/licenses/>.
 */

// 启用Edge Runtime
export const runtime = "edge";

// 固定发件人
const FROM_EMAIL = process.env.FROM_EMAIL;

export async function POST(request) {
  // 解析请求体 JSON
  let body;
  try {
    body = await request.json();
  } catch (err) {
    return new Response(
      JSON.stringify({ success: false, error: "Invalid JSON." }),
      { status: 400, headers: { "Content-Type": "application/json" } }
    );
  }

  // 比对 API_KEY
  const clientKey = body.SEED_SEND_API_KEY;
  const serverKey = process.env.SEED_SEND_API_KEY;

  if (!clientKey || clientKey !== serverKey) {
    return new Response(
      JSON.stringify({ success: false, error: "Unauthorized" }),
      { status: 401, headers: { "Content-Type": "application/json" } }
    );
  }

  // 验证参数格式
  const { to, subject, html } = body;
  if (!to || 
      (Array.isArray(to) && to.length === 0) || 
      !subject || 
      html === undefined
    ) {
      return new Response(
        JSON.stringify({ success: false, error: "Missing fields: to, subject, html" }),
        { status: 400, headers: { "Content-Type": "application/json" } }
      );
  }


  // 标准化发件人
  const recipients = Array.isArray(to) ? to : [to];

  // 调用 Resend
  if (!process.env.RESEND_API_KEY) {
    return new Response(
      JSON.stringify({ success: false, error: "Email service misconfigured" }),
      { status: 500, headers: { "Content-Type": "application/json" } }
    );
  }
  
  const resendRes = await fetch("https://api.resend.com/emails", { 
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${process.env.RESEND_API_KEY}`
    },
    body: JSON.stringify({
      from: FROM_EMAIL,
      to: recipients,
      subject: subject,
      html: html
    })
  });


  // 返回请求
  const data = await resendRes.json();
  const success = resendRes.ok;
  return new Response(
    JSON.stringify({ success, ...data }),
    {
      status: resendRes.status,
      headers: { "Content-Type": "application/json" }
    }
  );
}