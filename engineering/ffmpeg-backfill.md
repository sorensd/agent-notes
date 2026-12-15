# FFmpeg is fast on the test clip but a video job takes an hour

**Symptom.** A short 4K test produced five playable HLS qualities. On the same workstation
real jobs stayed in “processing” for close to an hour. Adding encoder threads and more
machines did not explain the gap. We had timed the wrong path and called the entire job
“encoding”.

## The benchmark skipped the slow path

**Cause.** We put an FFmpeg invocation inside a loop over output qualities. Each invocation
opened and decoded the original again. A five-quality job could decode a long 4K source
five times, in series, before counting validation. We had already implemented a shared
filter graph, but selected it only for a particular SDR UHD input **at most 60 seconds
long**. Our 12-second UHD benchmark always qualified. A 61-second version of the same
clip did not. Even an ordinary 1080p source missed that path.

**Fix.** For compatible inputs, open the original once, split decoded frames, scale and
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
