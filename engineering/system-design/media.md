# Media derivatives cost more than the originals

**Evidence.** [Dropbox reported 22% savings](https://dropbox.tech/infrastructure/lepton-image-compression-saving-22-losslessly-from-images-at-15mbs) on JPEG data with Lepton and exact reconstruction. [Netflix per-title encoding](https://netflixtechblog.com/per-title-encode-optimization-7e99442b62a2) selected different bitrate and resolution combinations by title. The first result concerns archive bytes. The second concerns playback quality and bandwidth.

## Decide what must survive

| Contract | Valid check | Example failure |
|---|---|---|
| Original download | Reconstruct exact input length and SHA-256 including metadata, sidecars as separate objects and original container bytes | A rotated or re-encoded image looks right but loses camera notes |
| Decoded samples | Compare every plane or sample at original depth, colorspace, alpha, layout and timing | A color conversion silently clips HDR values |
| Delivery rendition | Compare quality and size on representative devices, include human inspection | Fine lettering on a jersey disappears despite a high average quality score |

Keep the upload immutable until a reversible alternative passes the first test and independent disaster recovery. Hash each new export against its own accepted bytes. A different format generally has a different digest. Deduplicate exact uploads within their access domain first. Perceptual similarity can suggest review, never automatic deletion.

## Choose by actual input

- **Camera RAW** such as CR3, NEF or ARW may already be compressed. Preserve the proprietary container, embedded previews, maker notes and associated XMP edits. The [Library of Congress TIFF tag reference](https://www.loc.gov/preservation/digital/formats/content/tiff_tags.shtml) documents DNG OriginalRawFileData. Converting to DNG alone gives no original-byte guarantee. Count the embedded original when evaluating space. Try an ordinary lossless compressor with a hard resource cap and keep the smaller verified result. Reuse an embedded preview where suitable after checking orientation, dimensions and privacy.
- **Existing JPEG** can benefit from reversible bitstream recompression. [JPEG XL](https://jpeg.org/jpegxl/) supports JPEG reconstruction data. Test the specific encoder and decoder on progressive files, unusual metadata and malformed inputs. Recover the JPEG and compare the full digest. Keep the JPEG on unsupported cases. Budget decoder availability and random access before adopting any archival codec. Lepton is a historical benchmark.
- **PNG, layered artwork and designs** may have meaningful hidden layers, text and profiles. Keep a master plus a small edit recipe or [verified delta](storage.md). Generate flattened WebP or AVIF previews for display only. Strip sensitive preview metadata without modifying the master.
- **Uncompressed video** may benefit from [FFV1](https://github.com/FFmpeg/FFV1/blob/master/ffv1.md) for lossless video samples. Verify timestamps, audio, subtitles, color and every other track separately. Remuxing can change container bytes. **Existing MP4, HEVC and AV1** often leave little for another general compressor. Try exact deduplication and playback reuse before transcoding.
- **Audio** can use lossless sample coding for PCM when sample fidelity is the contract. Retain original headers and ancillary chunks for byte restoration. Avoid transcoding an already compressed call recording repeatedly. Follow [recording access and expiry](realtime.md).

## Stop multiplying renditions

Use the digest of the authorized source plus transform version, orientation, dimensions, crop, quality, color policy and watermark scope as the rendition identity. Limit allowed sizes and coalesce simultaneous misses. Invalidate by version when recipes change. Never share a personalized watermark across viewers.

Measure actual playback by title and device. Start with a playable fallback. Produce popular tiers ahead of time and rare ones on demand if startup delay permits. Compare motion-heavy matches with static interviews. Remove dominated choices where a smaller rendition gives equal or better measured quality. Preserve codec compatibility, aligned keyframes for switching and an accessible audio track. Track startup delay, rebuffers and delivered bytes. Use the [full backfill timing method](../ffmpeg-backfill.md) before adding encoders.

For example, 10,000 originals with six 2 MB renditions consume 120 GB just in derivatives. Two retained renditions use 40 GB. Compare the 80 GB difference with regeneration and extra egress before choosing expiry. Count orphaned segments, partial uploads, old manifests and provider versions.

## Keep the browser responsive

Read ranges and stream with bounded buffers. Run small transforms in a worker with cancellation. A worker can still exhaust device memory. For large restores, use a durable idempotent job keyed by authorized scope, source version and format. Bound concurrency, decoded pixels, duration, temporary disk and retries. Reject oversized inputs before expanding. Show progress separately from completion.

Publish a verified artifact only after success. Recheck access at download, support safe resume and set expiry. Delete abandoned partials and expired artifacts with a guarded sweep that skips active leases and retained masters. Test tab close, low memory, duplicate clicks, interrupted downloads and revocation during processing. Prefer a direct authenticated stream when no staging is needed.
