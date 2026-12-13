module.exports=async(req,res)=>{res.setHeader('Set-Cookie','rq_admin=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0');res.json({ok:true});};
