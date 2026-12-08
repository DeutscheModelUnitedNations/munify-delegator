/**
 * A `content-disposition` with the file's name: in full as UTF-8 (`filename*`, RFC 6266 and
 * RFC 5987), and as plain ASCII for clients that only read `filename` (accents dropped, anything
 * else outside it becomes `_`). `inline` shows the file in the browser, `attachment` saves it.
 */
export function contentDisposition({
	fileName,
	disposition = 'inline'
}: {
	fileName: string;
	disposition?: 'inline' | 'attachment';
}) {
	const ascii = fileName
		.normalize('NFKD')
		.replace(/[̀-ͯ]/g, '')
		.replace(/[^\w .-]/g, '_');
	// RFC 5987 allows fewer characters unescaped than `encodeURIComponent` leaves alone.
	const utf8 = encodeURIComponent(fileName).replace(
		/['()*!]/g,
		(char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`
	);
	return `${disposition}; filename="${ascii}"; filename*=UTF-8''${utf8}`;
}

/** A PDF made for one person's download: saved under `fileName`, never cached. */
export function pdfResponse({ bytes, fileName }: { bytes: Uint8Array; fileName: string }) {
	return new Response(new Uint8Array(bytes), {
		headers: {
			'content-type': 'application/pdf',
			'content-disposition': contentDisposition({ fileName, disposition: 'attachment' }),
			'cache-control': 'private, no-store'
		}
	});
}
