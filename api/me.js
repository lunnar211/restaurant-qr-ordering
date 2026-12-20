const crypto=require('crypto');
module.exports=async(req,res)=>{
 const admin=(process.env.ADMIN_EMAIL||'').toLowerCase();
 if(!admin||!process.env.ADMIN_PASSWORD)return res.json({loggedIn:false,configured:false});
 const token=crypto.createHmac('sha256',process.env.ADMIN_PASSWORD).update(admin).digest('hex');
 const cookie=req.headers.cookie||'';
 const loggedIn=cookie.includes('rq_admin='+token);
 res.json({loggedIn,configured:true,email:loggedIn?admin:null});
};
