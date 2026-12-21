"""Optional local test of the actual Redis Lua membership transitions.

Uses system liblua5.4 (Linux). Redis and cjson are isolated test doubles:
the stored tables are copied at every JSON boundary. No remote data is used.
"""
import ctypes as C
import ctypes.util
import subprocess
from pathlib import Path

source = subprocess.check_output(
    ["node", "--input-type=module", "-e",
     'import {memberLua} from "./server/members.js";process.stdout.write(memberLua)'],
    cwd=Path(__file__).resolve().parents[1], text=True)
harness = r'''
local db={}
local function copy(v)
  if type(v)~="table" then return v end
  local res={};for k,x in pairs(v) do res[k]=copy(x) end;return res
end
cjson={encode=copy,decode=copy}
redis={call=function(command,...)
  local a={...}
  if command=="GET" then return copy(db[a[1]]) end
  if command=="SET" then db[a[1]]=copy(a[2]);return "OK" end
  if command=="DEL" then for _,k in ipairs(a) do db[k]=nil end;return 1 end
  error(command)
end}
local transition = assert(load([====[__SOURCE__]====]))
local function op(action,input,now)
  KEYS={"test:"};ARGV={action,input,now or 100,86400};return transition()
end
local function login(subject,emailKey,session,grant)
  return op("login",{subject=subject,emailKey=emailKey,email=emailKey.."@gmail.com",emailAuthoritative=true,session=session,newId="m-"..subject,profileId="p-"..subject,grant=grant})
end
local function a(action,session,extra,now)
  local x=extra or {};x.session=session;return op(action,x,now)
end
local p={id="temporary-ii",expiresAt=1000,devices=3,profiles=2}
assert(login("unrecognized","unknown","sess").status==403)
local owner=login("owner","owner","s1",p)
assert(owner.role=="owner" and owner.accountCount==1 and owner.active)
assert(a("create-profile","s1",{name="Mountain",profileId="p2"}).selectedProfile=="p2")
assert(a("create-profile","s1",{name="Extra",profileId="p3"}).status==409)
assert(a("invite-batch","s1",{items={{email="friend@gmail.com",emailKey="friend",invitationId="i1"},{email="friend2@gmail.com",emailKey="friend2",invitationId="i2"}}}).accountCount==3)
assert(a("mark-invites","s1",{items={{emailKey="friend",invitationId="i1"},{emailKey="friend2",invitationId="i2"}},emailStatus="submitted"}).accounts.friend.emailStatus=="submitted")
assert(a("mark-invites","s1",{items={{emailKey="friend",invitationId="wrong"}},emailStatus="failed"}).accounts.friend.emailStatus=="submitted")
assert(a("invite","s1",{email="friend3@gmail.com",emailKey="friend3"}).status==409)
local friend=login("friend-sub","friend","s2")
assert(friend.role=="member" and friend.active and friend.accounts.owner==nil)
assert(a("invite","s2",{email="h@gmail.com",emailKey="h"}).status==403)
assert(a("create-profile","s2",{name="Forbidden",profileId="p3"}).status==403)
assert(a("select-profile","s2",{profileId="p-owner"}).selectedProfile=="p-owner")
assert(a("progress","s2",{profileId="p-owner",chapter="Home",correct=true}).profiles["p-owner"].correct==1)
assert(a("progress","s2",{profileId="p2",correct=true}).status==409)
assert(a("status","s1").profiles["p-owner"].visited.Home)
assert(a("status","s1").profiles["p2"].correct==0)
assert(login("friend-sub","friend","s3").active)
assert(a("status","s2").status==401)
assert(a("remove","s1",{slot="friend"}).accountCount==2)
assert(a("status","s3").status==401)
assert(a("invite-batch","s1",{items={{email="new@gmail.com",emailKey="new"},{email="friend2@gmail.com",emailKey="friend2"}}}).status==409)
assert(a("status","s1").accountCount==2)
assert(a("status","s1",{},1000).active==false)
assert(a("create-profile","s1",{name="Expired",profileId="x"},1000).status==403)
assert(a("logout","s1").ok)
assert(a("status","s1").status==401)
local life=login("forever","forever","s4",{id="permanent",expiresAt=0,devices=15,profiles=5})
assert(life.active and a("status","s4",{},1000000000).active)
assert(life.developerMaster==false)
local master=op("login",{subject="forever",emailKey="forever",email="forever@gmail.com",emailAuthoritative=true,session="s5",newId="unused",profileId="unused",grant={id="permanent",expiresAt=0,devices=15,profiles=5},ownerMaster=true})
assert(master.developerMaster==true and master.plan=="permanent")
assert(a("status","s5").developerMaster==true)
assert(a("invite","s5",{email="guest@gmail.com",emailKey="guest"}).accountCount==2)
local guest=login("guest-sub","guest","s6")
assert(guest.role=="member" and guest.developerMaster==false)
local badMaster=op("login",{subject="guest-sub",emailKey="guest",email="guest@gmail.com",emailAuthoritative=true,session="s7",newId="unused",profileId="unused",grant={id="permanent",expiresAt=0,devices=15,profiles=5},ownerMaster=true})
assert(badMaster.status==403)
assert(a("status","s6").developerMaster==false)

print("Membership Lua transitions passed: owner limits, invites, session replacement, profiles, progress isolation, expiry, revocation and lifetime.")
'''
lib = C.CDLL(ctypes.util.find_library("lua5.4") or "liblua5.4.so.0")
lib.luaL_newstate.restype = C.c_void_p
lib.luaL_openlibs.argtypes = [C.c_void_p]
lib.luaL_loadstring.argtypes = [C.c_void_p, C.c_char_p]
lib.lua_pcallk.argtypes = [C.c_void_p, C.c_int, C.c_int, C.c_int, C.c_longlong, C.c_void_p]
lib.lua_tolstring.argtypes = [C.c_void_p, C.c_int, C.c_void_p]
lib.lua_tolstring.restype = C.c_char_p
lib.lua_close.argtypes = [C.c_void_p]
state = lib.luaL_newstate()
try:
    lib.luaL_openlibs(state)
    result = lib.luaL_loadstring(state, harness.replace("__SOURCE__", source).encode())
    if not result:
        result = lib.lua_pcallk(state, 0, 0, 0, 0, None)
    if result:
        raise RuntimeError(lib.lua_tolstring(state, -1, None).decode())
finally:
    lib.lua_close(state)
