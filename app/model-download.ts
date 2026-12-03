import { gunzipSync } from 'fflate';
export async function decodeModelResponse(response: Response, expectedBytes: number, compressed: boolean): Promise<ArrayBuffer> {
    if (!response.ok)
        throw new Error('An anatomy file could not be loaded.');
    const payload = await response.arrayBuffer(), signature = new Uint8Array(payload, 0, Math.min(2, payload.byteLength));
    const gzip = compressed && signature[0] === 0x1f && signature[1] === 0x8b;
    let buffer = payload;
    if (gzip) {
        if (typeof DecompressionStream !== 'undefined')
            buffer = await new Response(new Blob([payload]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
        else {
            const decoded = gunzipSync(new Uint8Array(payload));
            const copy = new Uint8Array(decoded.byteLength);
            copy.set(decoded);
            buffer = copy.buffer;
        }
    }
    if (buffer.byteLength !== expectedBytes)
        throw new Error('An anatomy file was incomplete. Please reload the viewer.');
    return buffer;
}
