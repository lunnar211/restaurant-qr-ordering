const crypto=require('crypto');
module.exports=async(req,res)=>{
 if(req.method!=='POST')return res.status(405).json({error:'POST only'});
 const {email,password}=req.body||{};
 const admin=(process.env.ADMIN_EMAIL||'dipeshkarki8292@gmail.com').toLowerCase();
 if(!process.env.ADMIN_PASSWORD)return res.status(503).json({error:'Admin password not set yet. Owner: add ADMIN_PASSWORD in Vercel Environment Variables, then redeploy.'});
 const okEmail=String(email||'').toLowerCase()===admin;
 const a=Buffer.from(String(password||''));const b=Buffer.from(process.env.ADMIN_PASSWORD);
 const okPass=a.length===b.length&&crypto.timingSafeEqual(a,b);
 if(!okEmail||!okPass)return res.status(401).json({error:'Wrong email or password'});
 const token=crypto.createHmac('sha256',process.env.ADMIN_PASSWORD).update(admin).digest('hex');
 res.setHeader('Set-Cookie',`rq_admin=${token}; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=86400`);
 res.json({ok:true,email:admin});
};
