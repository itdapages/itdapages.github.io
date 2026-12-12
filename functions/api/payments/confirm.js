// POST /api/payments/confirm  { paymentKey, orderId, amount }
// 결제창에서 돌아온 뒤 호출. 금액이 주문과 같은지 확인한 다음 토스페이먼츠에 승인을 요청해요.
import { json, fail, db, getUser, checkEnv } from "../../_lib.js";

export async function onRequestPost({ request, env }) {
  const envErr = checkEnv(env);
  if (envErr) return fail(envErr, 500);

  const user = await getUser(request, env);
  if (!user) return fail("로그인이 필요해요.", 401);

  const { paymentKey, orderId, amount } = await request.json().catch(() => ({}));
  if (!paymentKey || !/^[A-Za-z0-9_-]{6,64}$/.test(orderId || "")) return fail("결제 정보가 올바르지 않아요.");

  try {
    const [order] = await db(env, `orders?order_id=eq.${orderId}&select=*,programs(title)`);
    if (!order || order.user_id !== user.id) return fail("주문을 찾을 수 없어요.", 404);
    const done = () => json({ ok: true, amount: order.amount, programTitle: order.programs?.title });
    if (order.status === "paid") return done();                  // 새로고침 등으로 다시 불려도 괜찮게
    if (order.amount !== Number(amount)) return fail("결제 금액이 주문과 달라요. 결제를 진행하지 않았어요.");

    const res = await fetch((env.TOSS_API_URL || "https://api.tosspayments.com") + "/v1/payments/confirm", {
      method: "POST",
      headers: {
        Authorization: "Basic " + btoa(env.TOSS_SECRET_KEY + ":"),
        "Content-Type": "application/json",
        "Idempotency-Key": orderId,
      },
      body: JSON.stringify({ paymentKey, orderId, amount: order.amount }),
    });
    const result = await res.json();

    if (!res.ok) {
      await db(env, `orders?order_id=eq.${orderId}`, { method: "PATCH", body: JSON.stringify({ status: "failed" }) });
      return fail(result.message || "결제 승인에 실패했어요.", 400);
    }

    await db(env, `orders?order_id=eq.${orderId}`, {
      method: "PATCH",
      body: JSON.stringify({
        status: "paid", payment_key: paymentKey, method: result.method || null,
        paid_at: result.approvedAt || new Date().toISOString(),
      }),
    });
    return done();
  } catch (e) {
    console.error(e);
    return fail("결제를 확인하는 중에 문제가 생겼어요.", 500);
  }
}
