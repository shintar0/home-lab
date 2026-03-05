import {
	DeleteObjectCommand,
	DeleteObjectsCommand,
	GetObjectCommand,
	PutObjectCommand,
	S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

/**
 * R2（Cloudflare R2 / MinIO互換）クライアント（バックエンド内部通信用）
 * dev環境ではコンテナ内部から直接 MinIO に接続する
 */
export const r2 = new S3Client({
	region: "auto",
	endpoint: process.env.R2_ENDPOINT,
	credentials: {
		accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
		secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
	},
	// MinIOではpath-styleのURLが必要（例: http://minio:9000/bucket/key）
	forcePathStyle: true,
});

/**
 * R2署名付きURL生成専用クライアント（ブラウザ公開URL用）
 * 署名のhostヘッダーをブラウザがアクセスする公開URLで計算するため、
 * R2_PUBLIC_ENDPOINT が設定されている場合はそちらを使用する
 */
const r2Presign = new S3Client({
	region: "auto",
	endpoint: process.env.R2_PUBLIC_ENDPOINT ?? process.env.R2_ENDPOINT,
	credentials: {
		accessKeyId: process.env.R2_ACCESS_KEY_ID ?? "",
		secretAccessKey: process.env.R2_SECRET_ACCESS_KEY ?? "",
	},
	forcePathStyle: true,
});

/**
 * R2から単一のオブジェクトを削除する
 * @param key 削除するオブジェクトのキー
 */
export const deleteObject = (key: string): Promise<unknown> =>
	r2.send(
		new DeleteObjectCommand({
			Bucket: process.env.R2_BUCKET ?? "",
			Key: key,
		}),
	);

/**
 * R2から複数のオブジェクトを一括削除する（最大1000件）
 * @param keys 削除するオブジェクトキーの配列
 */
export const deleteObjects = (keys: string[]): Promise<unknown> =>
	r2.send(
		new DeleteObjectsCommand({
			Bucket: process.env.R2_BUCKET ?? "",
			Delete: {
				Objects: keys.map((Key) => ({ Key })),
				Quiet: true,
			},
		}),
	);

/**
 * 指定したR2キーの署名付きGET URLを生成する（ブラウザ再生用）
 * @param key R2上のオブジェクトキー
 * @param expiresIn URLの有効期限（秒）、デフォルト1時間
 * @returns 署名付きURL（ブラウザからアクセス可能）
 */
export const getPresignedUrl = (
	key: string,
	expiresIn = 3600,
): Promise<string> =>
	getSignedUrl(
		r2Presign,
		new GetObjectCommand({
			Bucket: process.env.R2_BUCKET ?? "",
			Key: key,
		}),
		{ expiresIn },
	);

/**
 * ブラウザから直接R2へアップロードするための署名付きPUT URLを生成する
 * r2Presign クライアントを使うことで、署名のhostが公開URL（ブラウザからアクセス可能）になる
 * @param key R2上のオブジェクトキー
 * @param contentType アップロードファイルのContent-Type
 * @param expiresIn URLの有効期限（秒）、デフォルト1時間
 * @returns 署名付きPUT URL（ブラウザからアクセス可能）
 */
export const getPutPresignedUrl = (
	key: string,
	contentType: string,
	expiresIn = 3600,
): Promise<string> =>
	getSignedUrl(
		r2Presign,
		new PutObjectCommand({
			Bucket: process.env.R2_BUCKET ?? "",
			Key: key,
			ContentType: contentType,
		}),
		{ expiresIn },
	);

/**
 * R2から指定キーのオブジェクトをBufferとして取得する（サーバー内部処理用）
 * @param key R2上のオブジェクトキー
 * @returns オブジェクトのバイナリデータ
 */
export const getObjectAsBuffer = async (key: string): Promise<Buffer> => {
	const response = await r2.send(
		new GetObjectCommand({
			Bucket: process.env.R2_BUCKET ?? "",
			Key: key,
		}),
	);
	if (!response.Body) {
		throw new Error(`R2 object not found: ${key}`);
	}
	const bytes = await response.Body.transformToByteArray();
	return Buffer.from(bytes);
};

/**
 * サーバー内部からアクセス可能な署名付きGET URLを生成する（ffmpegなどサーバー側処理用）
 * 内部エンドポイント（R2_ENDPOINT）を使用するため、コンテナ内から直接アクセスできる
 * @param key R2上のオブジェクトキー
 * @param expiresIn URLの有効期限（秒）、デフォルト5分
 * @returns サーバー内部からアクセス可能な署名付きURL
 */
export const getInternalPresignedUrl = (
	key: string,
	expiresIn = 300,
): Promise<string> =>
	getSignedUrl(
		r2,
		new GetObjectCommand({
			Bucket: process.env.R2_BUCKET ?? "",
			Key: key,
		}),
		{ expiresIn },
	);
