import {
	DeleteObjectCommand,
	DeleteObjectsCommand,
	GetObjectCommand,
	ListObjectsV2Command,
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
 * @param bucket バケット名（省略時は R2_BUCKET）
 */
export const deleteObject = (
	key: string,
	bucket = process.env.R2_BUCKET ?? "",
): Promise<unknown> =>
	r2.send(
		new DeleteObjectCommand({
			Bucket: bucket,
			Key: key,
		}),
	);

/**
 * R2から複数のオブジェクトを一括削除する（最大1000件）
 * @param keys 削除するオブジェクトキーの配列
 * @param bucket バケット名（省略時は R2_BUCKET）
 */
export const deleteObjects = (
	keys: string[],
	bucket = process.env.R2_BUCKET ?? "",
): Promise<unknown> =>
	r2.send(
		new DeleteObjectsCommand({
			Bucket: bucket,
			Delete: {
				Objects: keys.map((Key) => ({ Key })),
				Quiet: true,
			},
		}),
	);

/**
 * R2にオブジェクトをアップロードする（サーバー内部処理用）
 * @param key R2上のオブジェクトキー
 * @param body アップロードする内容
 * @param contentType Content-Type
 * @param bucket バケット名（省略時は R2_BUCKET）
 */
export const putObject = (
	key: string,
	body: Buffer | string,
	contentType: string,
	bucket = process.env.R2_BUCKET ?? "",
): Promise<unknown> =>
	r2.send(
		new PutObjectCommand({
			Bucket: bucket,
			Key: key,
			Body: body,
			ContentType: contentType,
		}),
	);

/**
 * 指定したR2キーの署名付きGET URLを生成する（ブラウザ再生用）
 * @param key R2上のオブジェクトキー
 * @param expiresIn URLの有効期限（秒）、デフォルト1時間
 * @param bucket バケット名（省略時は R2_BUCKET）
 * @returns 署名付きURL（ブラウザからアクセス可能）
 */
export const getPresignedUrl = (
	key: string,
	expiresIn = 3600,
	bucket = process.env.R2_BUCKET ?? "",
): Promise<string> =>
	getSignedUrl(
		r2Presign,
		new GetObjectCommand({
			Bucket: bucket,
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
 * @param bucket バケット名（省略時は R2_BUCKET）
 * @returns 署名付きPUT URL（ブラウザからアクセス可能）
 */
export const getPutPresignedUrl = (
	key: string,
	contentType: string,
	expiresIn = 3600,
	bucket = process.env.R2_BUCKET ?? "",
): Promise<string> =>
	getSignedUrl(
		r2Presign,
		new PutObjectCommand({
			Bucket: bucket,
			Key: key,
			ContentType: contentType,
		}),
		{ expiresIn },
	);

/**
 * R2から指定キーのオブジェクトをBufferとして取得する（サーバー内部処理用）
 * @param key R2上のオブジェクトキー
 * @param bucket バケット名（省略時は R2_BUCKET）
 * @returns オブジェクトのバイナリデータ
 */
export const getObjectAsBuffer = async (
	key: string,
	bucket = process.env.R2_BUCKET ?? "",
): Promise<Buffer> => {
	const response = await r2.send(
		new GetObjectCommand({
			Bucket: bucket,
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
 * R2から指定キーのオブジェクトを文字列として取得する（サーバー内部処理用）
 * @param key R2上のオブジェクトキー
 * @param bucket バケット名（省略時は R2_BUCKET）
 * @returns オブジェクトの文字列データ
 */
export const getObjectAsString = async (
	key: string,
	bucket = process.env.R2_BUCKET ?? "",
): Promise<string> => {
	const response = await r2.send(
		new GetObjectCommand({
			Bucket: bucket,
			Key: key,
		}),
	);
	if (!response.Body) {
		throw new Error(`R2 object not found: ${key}`);
	}
	return response.Body.transformToString();
};

/**
 * R2の指定プレフィックス配下のオブジェクトキー一覧を取得する
 * @param prefix プレフィックス（例: "money/"）
 * @param bucket バケット名（省略時は R2_BUCKET）
 * @returns オブジェクトキーの配列
 */
export const listObjects = async (
	prefix: string,
	bucket = process.env.R2_BUCKET ?? "",
): Promise<string[]> => {
	const keys: string[] = [];
	let continuationToken: string | undefined;
	do {
		const response = await r2.send(
			new ListObjectsV2Command({
				Bucket: bucket,
				Prefix: prefix,
				ContinuationToken: continuationToken,
			}),
		);
		for (const obj of response.Contents ?? []) {
			if (obj.Key) keys.push(obj.Key);
		}
		continuationToken = response.NextContinuationToken;
	} while (continuationToken);
	return keys;
};

/**
 * サーバー内部からアクセス可能な署名付きGET URLを生成する（ffmpegなどサーバー側処理用）
 * 内部エンドポイント（R2_ENDPOINT）を使用するため、コンテナ内から直接アクセスできる
 * @param key R2上のオブジェクトキー
 * @param expiresIn URLの有効期限（秒）、デフォルト5分
 * @param bucket バケット名（省略時は R2_BUCKET）
 * @returns サーバー内部からアクセス可能な署名付きURL
 */
export const getInternalPresignedUrl = (
	key: string,
	expiresIn = 300,
	bucket = process.env.R2_BUCKET ?? "",
): Promise<string> =>
	getSignedUrl(
		r2,
		new GetObjectCommand({
			Bucket: bucket,
			Key: key,
		}),
		{ expiresIn },
	);
