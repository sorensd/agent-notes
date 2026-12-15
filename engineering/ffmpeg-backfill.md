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

Neither number establishes the improvement for long footage. In particular, do not
attribute the whole hour to the codec or promise a fivefold speedup: the outputs still
need five encodes. Record CPU time, peak memory and elapsed time per stage.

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
