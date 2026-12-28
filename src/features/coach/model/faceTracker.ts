/**
 * Признаки с камеры считаются в браузере: поворот головы, освещённость и резкость кадра.
 * На сервер уходят только эти числа, видео никуда не отправляется.
 * Модель лица MediaPipe загружается из интернета при первом включении камеры.
 */
const VISION = 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14'
const FACE_MODEL =
  'https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task'
const WIDTH = 64
const HEIGHT = 48

export interface FaceFrame {
  t: number
  detected: boolean
  yaw: number | null
  lum: number
  sharp: number
}

export interface FaceTracker {
  sample(t: number): FaceFrame | null
  stop(): void
}

interface Landmarker {
  detectForVideo(video: HTMLVideoElement, timestamp: number): { facialTransformationMatrixes?: Array<{ data: number[] }> }
  close(): void
}

interface VisionModule {
  FilesetResolver: { forVisionTasks(path: string): Promise<unknown> }
  FaceLandmarker: { createFromOptions(fileset: unknown, options: object): Promise<Landmarker> }
}

const round = (value: number, digits: number) => Number(value.toFixed(digits))

/** Средняя яркость и средний модуль лапласиана (проверка размытости) по кадру 64×48. */
export function imageQuality(pixels: Uint8ClampedArray, width: number, height: number) {
  const gray = new Float32Array(width * height)
  let lum = 0
  for (let i = 0; i < gray.length; i++) {
    const value = 0.299 * pixels[4 * i]! + 0.587 * pixels[4 * i + 1]! + 0.114 * pixels[4 * i + 2]!
    gray[i] = value
    lum += value
  }
  let sharp = 0
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const i = y * width + x
      sharp += Math.abs(4 * gray[i]! - gray[i - 1]! - gray[i + 1]! - gray[i - width]! - gray[i + width]!)
    }
  }
  return { lum: lum / gray.length, sharp: sharp / ((width - 2) * (height - 2)) }
}

/** Поворот головы из матрицы преобразования лица (4×4, по столбцам): yaw = atan2(R02, R22). */
export const yawFromMatrix = (m: number[]) => (Math.atan2(m[8] ?? 0, m[10] ?? 1) * 180) / Math.PI

export async function startFaceTracker(stream: MediaStream): Promise<FaceTracker> {
  const vision = (await import(/* @vite-ignore */ `${VISION}/vision_bundle.mjs`)) as VisionModule
  const fileset = await vision.FilesetResolver.forVisionTasks(`${VISION}/wasm`)
  const landmarker = await vision.FaceLandmarker.createFromOptions(fileset, {
    baseOptions: { modelAssetPath: FACE_MODEL },
    runningMode: 'VIDEO',
    numFaces: 1,
    outputFacialTransformationMatrixes: true,
  })

  const video = document.createElement('video')
  video.muted = true
  video.playsInline = true
  video.srcObject = stream
  await video.play()

  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const context = canvas.getContext('2d', { willReadFrequently: true })
  if (!context) throw new Error('Canvas недоступен')

  return {
    sample(t) {
      if (video.readyState < 2) return null
      context.drawImage(video, 0, 0, WIDTH, HEIGHT)
      const { lum, sharp } = imageQuality(context.getImageData(0, 0, WIDTH, HEIGHT).data, WIDTH, HEIGHT)
      const matrix = landmarker.detectForVideo(video, performance.now()).facialTransformationMatrixes?.[0]?.data
      return {
        t,
        detected: Boolean(matrix),
        yaw: matrix ? round(yawFromMatrix(matrix), 1) : null,
        lum: round(lum, 1),
        sharp: round(sharp, 2),
      }
    },
    stop() {
      landmarker.close()
      video.srcObject = null
    },
  }
}
