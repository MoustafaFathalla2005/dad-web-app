
export async function acceptance(env,to,ticket,connect){
 if(env.VERCEL_ENV!=='production'||!env.BAYAN_MAIL_USER||!env.BAYAN_MAIL_PASSWORD)return false
 if(!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(to)||!/^[-_a-zA-Z0-9]{24}$/.test(ticket))return false
 try{
  connect??=(await import("nodemailer")).default.createTransport
  const mail=connect({host:'smtp.gmail.com',port:465,secure:true,connectionTimeout:6000,greetingTimeout:5000,socketTimeout:9000,
   auth:{user:env.BAYAN_MAIL_USER,pass:env.BAYAN_MAIL_PASSWORD}})
  const result=await mail.sendMail({from:env.BAYAN_MAIL_USER,to,subject:'بيان · تم قبول طلب انضمامك',
   text:'أهلًا بك في بيان. عيّن كلمة مرورك من الرابط التالي خلال ٣٠ دقيقة. لا تشارك الرابط مع أي شخص. إذا لم تطلب الانضمام، تجاهل الرسالة.\nhttps://bayan-arabic-school.vercel.app/activate.html#'+ticket})
  return result.accepted?.length===1
 }catch{return false}
}
