// One function for the small account endpoints (Vercel Hobby allows 12 functions).
// /api/get, /api/delete, /api/disconnect, /api/log and /api/info are rewritten here (see vercel.json).
const H={get:require('../lib/acct/get'),delete:require('../lib/acct/delete'),disconnect:require('../lib/acct/disconnect'),log:require('../lib/acct/log'),info:require('../lib/acct/info'),recover:require('../lib/acct/recover'),setword:require('../lib/acct/setword'),login:require('../lib/acct/login')};
module.exports=(req,res)=>{const a=new URL(req.url,'http://x').searchParams.get('a');const h=Object.prototype.hasOwnProperty.call(H,a)?H[a]:null;if(!h){res.statusCode=404;return res.end()}return h(req,res)};
