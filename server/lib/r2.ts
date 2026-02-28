import { GetObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * R2（Cloudflare R2 / MinIO互換）クライアント
 * dev環境ではMinIOを使用し、prod環境ではCloudflare R2を使用する
 */
export const r2 = new S3Client({
	region: "auto",
	endpoint: process.env.R2_ENDPOINT?.replace(":9000", ":9100"),
	credentials: {
		accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
		secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
	},
	// MinIOではpath-styleのURLが必要（例: http://minio:9100/bucket/key）
	forcePathStyle: true,
});

/**
 * 指定したR2キーの署名付きURLを生成する
 * @param key R2上のオブジェクトキー
 * @param expiresIn URLの有効期限（秒）、デフォルト1時間
 * @returns 署名付きURL
 */
export const getPresignedUrl = (
	key: string,
	expiresIn = 3600,
): Promise<string> =>
	getSignedUrl(
		r2,
		new GetObjectCommand({
			Bucket: process.env.R2_BUCKET ?? "",
			Key: key,
		}),
		{ expiresIn },
	);
