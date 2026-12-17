export async function onRequestPost({ request, env }) {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  };

  if (!env.RESEND_API_KEY) {
    return new Response(JSON.stringify({ success: false, message: "خدمة البريد غير مضبوطة بعد." }), { status: 503, headers });
  }

  try {
    const form = await request.formData();
    const fields = [
      ["الاسم بالكامل", "الاسم بالكامل"],
      ["السن", "السن"],
      ["رقم الهاتف", "رقم الهاتف"],
      ["البريد الإلكتروني", "البريد الإلكتروني"],
      ["الفرقة أو المجموعة الكشفية", "الفرقة أو المجموعة الكشفية"],
      ["الجمعية الكشفية", "الجمعية الكشفية"],
      ["المحافظة", "المحافظة"],
      ["حضور معرض", "حضور معرض"],
    ];

    const values = fields.map(([label, key]) => [label, String(form.get(key) || "").trim()]);
    const required = ["الاسم بالكامل", "السن", "رقم الهاتف", "الفرقة أو المجموعة الكشفية", "الجمعية الكشفية", "حضور معرض"];
    for (const key of required) {
      if (!String(form.get(key) || "").trim()) {
        return new Response(JSON.stringify({ success: false, message: "من فضلك أكمل البيانات المطلوبة." }), { status: 400, headers });
      }
    }

    const html = `<div dir="rtl" style="font-family:Arial,sans-serif;line-height:1.9"><h2>طلب تقديم جديد - شارة الأرشيف الكشفي المصري</h2><table cellpadding="8" cellspacing="0" border="1" style="border-collapse:collapse">${values.map(([label, value]) => `<tr><th align="right">${escapeHtml(label)}</th><td>${escapeHtml(value || "—")}</td></tr>`).join("")}</table></div>`;

    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: "Archive Badge <onboarding@resend.dev>",
        to: ["eslam.solimaany@gmail.com"],
        subject: "طلب تقديم جديد - شارة الأرشيف الكشفي المصري",
        html,
        reply_to: String(form.get("البريد الإلكتروني") || "").trim() || undefined,
      }),
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      return new Response(JSON.stringify({ success: false, message: "تعذر إرسال البريد حاليًا.", details: result.message || result.name || "Email provider error" }), { status: 502, headers });
    }

    return new Response(JSON.stringify({ success: true, id: result.id }), { status: 200, headers });
  } catch (error) {
    return new Response(JSON.stringify({ success: false, message: "حدث خطأ أثناء معالجة الطلب." }), { status: 500, headers });
  }
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  })[char]);
}
