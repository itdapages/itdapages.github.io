// POST /api/orders  { programId, name, phone }
// 결제창을 열기 전에 주문을 만들어 두는 곳. 가격·정원은 브라우저 값을 믿지 않고 DB에서 다시 확인해요.
import { json, fail, db, getUser, checkEnv } from "../_lib.js";

export async function onRequestPost({ request, env }) {
  const envErr = checkEnv(env);
  if (envErr) return fail(envErr, 500);

  const user = await getUser(request, env);
  if (!user) return fail("로그인이 필요해요.", 401);

  const { programId, name, phone } = await request.json().catch(() => ({}));
  const cleanName = String(name || "").trim().slice(0, 30);
  const cleanPhone = String(phone || "").replace(/[^0-9]/g, "");
  if (!programId || !/^[0-9a-f-]{36}$/i.test(programId)) return fail("모임 정보가 올바르지 않아요.");
  if (!cleanName) return fail("이름을 입력해 주세요.");
  if (!/^0\d{8,10}$/.test(cleanPhone)) return fail("휴대폰 번호를 확인해 주세요.");

  try {
    const [program] = await db(env, `programs?id=eq.${programId}&select=id,title,price,capacity,is_open`);
    if (!program) return fail("찾는 모임이 없어요.", 404);
    if (!program.is_open) return fail("모집이 마감된 모임이에요.");

    const paid = await db(env, `orders?program_id=eq.${programId}&user_id=eq.${user.id}&status=eq.paid&select=id`);
    if (paid.length) return fail("이미 신청한 모임이에요. 마이페이지에서 확인해 주세요.");

    const [seat] = await db(env, `program_seats?program_id=eq.${programId}&select=taken`);
    if ((seat?.taken || 0) >= program.capacity) return fail("자리가 모두 찼어요.");

    const orderId = "itda_" + crypto.randomUUID().replace(/-/g, "").slice(0, 24);
    await db(env, "orders", {
      method: "POST",
      body: JSON.stringify({
        order_id: orderId, user_id: user.id, program_id: program.id, amount: program.price,
        applicant_name: cleanName, applicant_phone: cleanPhone,
      }),
    });
    return json({ orderId, amount: program.price, orderName: program.title.slice(0, 100) });
  } catch (e) {
    console.error(e);
    return fail("주문을 만들지 못했어요. 잠시 후 다시 시도해 주세요.", 500);
  }
}
