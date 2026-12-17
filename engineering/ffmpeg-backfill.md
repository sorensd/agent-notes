# FFmpeg is fast on the test clip but a video job takes an hour

**Symptom.** A short 4K test produced five playable HLS qualities. On the same workstation
real jobs stayed in “processing” for close to an hour. Adding encoder threads and more
machines did not explain the gap. We had timed the wrong path and called the entire job
“encoding”.

## We made the wrong system faster

The most expensive mistake happened **before the first benchmark**. The request was fast
private previews and smooth playback. We turned it into a requirement to produce and
store every rendition of every file before anyone asked to see it. The user had to point
out that the platform already offered image transformations, then ask the same question
about video. Finding those options was our job.

We already had a [never reinvent the wheel rule](coding-agent-instructions.md). We thought
we were following it because we used FFmpeg rather than writing a codec. Look one level
up. We were writing a media service: a dispatcher, database leases, two signed host
clients, a container path, replay protection, a transfer protocol, retries, progress
reporting and a separate watcher. Each new part fixed a real problem introduced by the
parts before it. The decision to own the entire service never got the same scrutiny.

**What it cost.** One video package was about 1.23 GB across 636 objects. A late failure
could spend the download, CPU time, electricity and upload again. We tested codecs,
tuned thread counts, built recovery logic and investigated idle workers. A controlled
clip went from roughly 162 to 82 seconds. That was real progress on encoding and **no
evidence at all** that we should be running an encoding fleet. We did not meter energy
or total labour; don't invent a dollar figure. Even stopping cost work: a paused container
still occupied a host and its service timer was still enabled for the next boot.

### What replaced it, and what did not

| User outcome | Smaller solution | Evidence and boundary |
|---|---|---|
| Fast private photo grid and zoom | Authorize first, transform the requested size with [Cloudflare Images](https://developers.cloudflare.com/images/transform-images/bindings/), scope caches by tenant, asset, source version and transform preset. Reauthorize every hit. | Shipped. A synthetic 4K photo produced three WebP sizes in the Worker simulator. A second thumbnail request hit cache. A separate fixed PNG verified the live binding. No bulk photo backfill required. |
| Posters or short video previews | Check Media Transformations against the actual input distribution. | The size check alone excluded nearly half of the videos. A working small clip would not have established coverage. |
| Adaptive video | Compare managed streaming with the existing player and its bandwidth and dropped-frame controls. | [Cloudflare Stream](https://developers.cloudflare.com/stream/pricing/) was a separate subscription in that deployment, not something to enable on the user's behalf. Evaluated, **not deployed**. |
| Occasional original-quality viewing | Offer the existing original explicitly where download rights, byte ranges and browser codec support allow it. | A design option, not a shipped feature. An original is not an adaptive rendition. Never silently fetch it when a preview fails. |

We also turned a preference for nearby processing into a legal residency requirement.
That sent us off to prototype a second image engine. Ask what is mandatory **before**
ruling out a built-in service. Do not infer permission to move data the other way either.
A genuine residency, privacy or offline requirement can absolutely change the answer.

### Before writing a dispatcher

Put this in the plan or review, not in a new planning system. One line per answer is
enough. Do it **before** splitting implementation among agents.

1. **Outcome:** What must a person actually see or do? Which work can we skip entirely
   for an item nobody ever opens? Separate hard constraints from preferences.
2. **Reuse:** What already exists in the app, browser, platform or as a maintained
   service? Check current official limits, account entitlement, recurring cost and
   data handling. Unknown is not unsupported. A paid option is not permission to buy.
3. **Proof:** Try the smallest permitted end-to-end example, including one awkward input.
   Check first view, repeat view, denied access, stale source and failure. For a claim
   about a whole library, count how many inputs actually fit, using metadata first.
4. **Exception:** Name the exact unmet requirement and the evidence. Build only the
   missing part. No demonstrated gap means **no custom service**. If approval is the
   only blocker, present the trade-off and pause that part instead of building a fleet.

**Stop and revisit the choice** when a modest feature first needs a new persistent queue,
second machine, credential, bulk migration or dedicated monitoring service. One reviewer
should try to remove that component, not just review its implementation. If the proposal
is “more parallel workers”, first ask why the job exists and whether the bottleneck is
encoding, transfer or verification. Speeding up the wrong stage can multiply the waste.

For this case the decision could have fit in one sentence: **transform private photos
on first view; defer paid adaptive video until approved; don't make either wait for a
library-wide transcode.** The rest of this note is for cases where the custom encoder
really is required.

## The benchmark skipped the slow path

**Cause.** We put an FFmpeg invocation inside a loop over output qualities. Each invocation
opened and decoded the original again. A five-quality job could decode a long 4K source
five times, in series, before counting validation. We had already implemented a shared
filter graph, but selected it only for a particular SDR UHD input **at most 60 seconds
long**. Our 12-second UHD benchmark always qualified. A 61-second version of the same
clip did not. Even an ordinary 1080p source missed that path.

**Fix.** For compatible inputs, open the original once, [split decoded frames and scale](https://ffmpeg.org/ffmpeg-filters.html) then
encode the renditions in one graph. Preserve a full-resolution branch. Share an
uncompressed intermediate for smaller outputs; never transcode a compressed rendition
into the next. Budget threads across the graph, not once per output. Keep an explicit
fallback for unsupported formats and a failed graph. Discard partial siblings before
fallback and log why it ran. A silent fallback can cost a whole extra pass.

Count source decodes, not just successful outputs. Test both sides of every fast-path
predicate: in this case 59/60/61 seconds, HD/UHD, rotated input, colour and pixel format.
Run a representative long clip under the actual host limits. Assert the number of source
opens in the ladder step, expected levels, aligned keyframes, seekability and output size.

**What we measured.** Two local runs of the same 12-second synthetic fixtures, including
package validation but excluding network transfer. These are observations, not an SLA.

| Input | Before | After | Outputs | What changed |
|---|---:|---:|---:|---|
| 1080p60 | 11.42 s | 9.11 s | 28 | Shared decode instead of separate passes |
| 2160p60 | 26.17 s | 23.32 s | 34 | Already shared; changed thread allocation |

**Crossing the cutoff.** We then looped the synthetic 2160p60 H.264 source to 61 seconds
and instrumented the ladder invocations. The old version ran five separate passes
(140.14 seconds combined); the new one ran a single graph (62.32 seconds). Total package
time including validation was **161.96 vs 82.02 seconds**. Both produced five levels
and 121 objects, checked against their respective receipts. This was one low-priority
run per version on a shared workstation, not a production throughput estimate. Five
outputs still need five encodes. A single decode cannot make them free.

## The next slow path was the pixel format

A rotated, full-range SDR phone recording still took the serial path. Our predicate
accepted `yuv420p`, but the decoder reported `yuvj420p`. We reproduced it with a short
synthetic 4K30 HEVC input, a 90-degree display rotation and AAC audio. **HEVC was the
input codec, not an output choice.** Each rendition used `libx264` to produce H.264.

Widening the predicate alone failed twice:

1. The shared graph reported `Cannot allocate memory` under the process address-space
   cap and silently fell back. Limiting glibc malloc arenas with `MALLOC_ARENA_MAX=2`
   let the graph run under the **same** cap. Measure virtual memory as well as resident
   memory, and test the actual allocator, thread count and sandbox together.
2. A requested pixel format alone did not guarantee the intended output range. The
   validator still saw full-range samples. We requested limited-range conversion in
   the scaler (`out_range=tv`) and declared the matching encoder range (`-color_range tv`).
   Relabelling the stream without converting the values is not a fix.

The corrected synthetic fixture produced five validated portrait resolutions through
2160×3840 with AAC in one graph. Reprobe the encoded outputs, not just the command line.
Keep HDR tone mapping separate from this SDR case.

## The encoder was finished while “encoding” kept climbing

**Cause.** One package contained 615 media segments and 636 objects in total. The sender
waited for a signed request, storage write and acknowledgement for **each object** before
sending the next. Reusing the TLS connection saved handshakes but left that chain intact.
Final readback was serial too. The job age limit included transfer time. Losing the lease
after a late upload could send an already encoded source back through FFmpeg.

**Fix.** Time queue wait, source fetch, decode/encode, local validation, upload, dispatcher
readback and publication separately. Show bytes acknowledged alongside segments received;
small segments make bytes per second plunge even while requests complete. For an uplink
in bits/s, the ideal transfer floor is `8 × output bytes / uplink bits per second`. At
150 Mbps, 1.23 GB takes at least 65.6 seconds, even before request latency. More CPUs
cannot beat that floor.

Use bounded concurrent transfers and group small segments by both bytes and count.
If requests are signed with an increasing sequence, one global counter rejects valid
out-of-order deliveries. Use independent replay protection per job and lane. Give the
dispatcher a sealed inventory; on a lost response reconcile the affected object, repair
only confirmed absences and never overwrite a conflicting digest. Keep final verification
bounded and publish only after it passes. A registered inventory is not a completed upload.

Test out-of-order completion, a missing fragment, a lost acknowledgement after a successful
write, and a slow final check. A healthy upload needs renewable leases within its approved
window, not a new encode just because a short-clip timeout elapsed. Check actual runnable
jobs too: five containers cannot accelerate one video if the scheduler admits one at a time.

**Why it was hard to find.** Correct playlists and passing seek tests proved the outputs
worked, not how many times the source was decoded. CPU graphs described the encoder while
the dashboard measured a lease. The fastest way to separate them was to compare the
last FFmpeg exit with the first and last storage receipts for the **same attempt**.

See [Worker uploads](../platform/cloudflare-workers.md#18-uploads-stream-through-the-worker)
for the request path that still sits between the encoder and storage.
