/** 画像ファイルを Canvas でリサイズ・JPEG 圧縮して base64 DataURL を返す */
export async function compressImage(
	file: File,
	maxSize = 300,
	quality = 0.7,
): Promise<string> {
	return new Promise((resolve, reject) => {
		const img = new Image();
		const url = URL.createObjectURL(file);
		img.onload = () => {
			URL.revokeObjectURL(url);
			const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
			const canvas = document.createElement("canvas");
			canvas.width = Math.round(img.width * scale);
			canvas.height = Math.round(img.height * scale);
			const ctx = canvas.getContext("2d");
			if (!ctx) {
				reject(new Error("Canvas context を取得できませんでした"));
				return;
			}
			ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
			resolve(canvas.toDataURL("image/jpeg", quality));
		};
		img.onerror = reject;
		img.src = url;
	});
}
