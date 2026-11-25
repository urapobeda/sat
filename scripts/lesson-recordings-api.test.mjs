import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";
import { z } from "zod";

const id = "00000000-0000-4000-8000-000000000001";
const state = { role: "teacher", calls: [], error: null, rows: [], z };
globalThis.__recordingTest = state;
const dataUrl = text => "data:text/javascript;base64," + Buffer.from(text).toString("base64");
const mock = dataUrl(`const s=globalThis.__recordingTest;
export const z=s.z;export const NextResponse={json:(v,i)=>Response.json(v,i)};
const db={rpc(name,args){s.calls.push({name,args});return {
  range:async(from)=>({data:from===0?s.rows:[],error:s.error}),
  then(resolve,reject){return Promise.resolve({data:null,error:s.error}).then(resolve,reject);}
};}};
export const getGroupStaff=async()=>s.role&&s.role!=='student'?{actor:{id:'${id}',role:s.role},db}:null;
export const getApiRoleActor=async()=>s.role?{id:'${id}',role:s.role}:null;
export const getSupabaseUserClient=()=>db;`);
const transpile = source => dataUrl(ts.transpileModule(source, { compilerOptions: { module: 99, target: 9 } }).outputText);
async function load(filename, real = {}) {
  let source = (await readFile(new URL(filename, import.meta.url), "utf8")).replace('import "server-only";', "");
  source = source.replace(/from "([^"]+)"/g, (_, name) => `from "${real[name] ?? mock}"`);
  return transpile(source);
}
const helpers = {
  "@/lib/server/lessonAccess": await load("../lib/server/lessonAccess.ts"),
  "@/lib/lessonRecordings": await load("../lib/lessonRecordings.ts")
};
const { safeRecordingUrl } = await import(helpers["@/lib/lessonRecordings"]);
const list = await import(await load("../app/api/lessons/recordings/route.ts", helpers));
const update = await import(await load("../app/api/teacher/lessons/[lessonId]/recording/route.ts", helpers));
const request = (body = {}) => ({ json: async () => body, headers: new Headers({ authorization: "Bearer fixture" }), nextUrl: new URL("http://localhost/api/lessons/recordings") });
const context = (lessonId = id) => ({ params: Promise.resolve({ lessonId }) });

// URL normalization shared by client and server.
assert.equal(safeRecordingUrl("  https://youtu.be/abc123 "), "https://youtu.be/abc123");
for (const bad of ["", "http://example.com/x", "javascript:alert(1)", "https://user:pw@example.com/x", "https://localhost/x", "https://exa mple.com", "ftp://example.com/x", `https://example.com/${"a".repeat(2000)}`]) {
  assert.equal(safeRecordingUrl(bad), "", bad);
}

// Guests and students cannot write; guests cannot read.
state.role = null;
assert.equal((await list.GET(request())).status, 403);
assert.equal((await update.PUT(request({ url: "https://example.com/r" }), context())).status, 403);
state.role = "student";
assert.equal((await update.PUT(request({ url: "https://example.com/r" }), context())).status, 403);
assert.equal(state.calls.length, 0, "denied requests never reach the database");

// Students read through the user-context RPC.
state.rows = [{ lesson_id: id, url: "https://example.com/r" }];
let response = await list.GET(request());
assert.equal(response.status, 200);
assert.deepEqual((await response.json()).recordings, state.rows);
assert.equal(state.calls.at(-1).name, "list_my_lesson_recordings");

// Missing migration: empty list instead of an error page.
state.error = { code: "PGRST202" };
response = await list.GET(request());
assert.equal(response.status, 200);
assert.deepEqual(await response.json(), { recordings: [], unavailable: true });
state.error = { code: "42501" };
assert.equal((await list.GET(request())).status, 403);
state.error = null;

// Staff writes are validated before the RPC.
state.role = "teacher"; state.calls = [];
assert.equal((await update.PUT(request({ url: "https://example.com/r" }), context("not-a-uuid"))).status, 404);
for (const body of [{ url: "http://example.com/r" }, { url: "javascript:alert(1)" }, { url: 5 }, null]) {
  assert.equal((await update.PUT(request(body), context())).status, 400, JSON.stringify(body));
}
assert.equal(state.calls.length, 0, "invalid input never reaches the database");
response = await update.PUT(request({ url: " https://example.com/r " }), context());
assert.equal(response.status, 200);
assert.deepEqual(state.calls.at(-1), { name: "set_lesson_recording", args: { p_lesson: id, p_url: "https://example.com/r" } });
response = await update.PUT(request({ url: "" }), context());
assert.equal(response.status, 200);
assert.deepEqual(state.calls.at(-1).args, { p_lesson: id, p_url: null }, "an empty field removes the recording");
state.error = { code: "42501" };
assert.equal((await update.PUT(request({ url: "https://example.com/r" }), context())).status, 403, "SQL ownership check maps to 403");
state.error = { code: "42883" };
assert.equal((await update.PUT(request({ url: "https://example.com/r" }), context())).status, 503);

console.log("Lesson recording API tests passed (https-only links, role guards, validation before RPC, removal and pre-migration fallback)");
