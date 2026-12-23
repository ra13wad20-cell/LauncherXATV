package com.novatv.launcher.ui

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import kotlin.math.PI
import kotlin.math.sin

private data class StarSeed(val x: Float, val y: Float, val radius: Float, val phase: Float)

/**
 * Lightweight animated mountains & nature background tuned for low-RAM Android TV boxes.
 * Reuses pre-allocated Path objects to avoid GC allocations on every animation frame.
 */
@Composable
fun AnimatedNatureBackground(modifier: Modifier = Modifier) {
    val transition = rememberInfiniteTransition(label = "natureBg")

    val drift by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 36_000, easing = LinearEasing),
            repeatMode = RepeatMode.Restart,
        ),
        label = "drift",
    )

    val stars = remember {
        List(16) { i ->
            val fx = ((i * 73 + 17) % 100) / 100f
            val fy = ((i * 41 + 9) % 44) / 100f
            val r = 1.3f + (i % 2) * 0.8f
            val ph = (i * 0.9f) % (2f * PI.toFloat())
            StarSeed(fx, fy, r, ph)
        }
    }

    // Pre-allocate reusable Paths to keep frame allocations near zero
    val farPath = remember { Path() }
    val midPath = remember { Path() }
    val frontPath = remember { Path() }

    Canvas(modifier = modifier.fillMaxSize()) {
        val w = size.width
        val h = size.height
        val angle = drift * 2f * PI.toFloat()
        val wave = sin(angle)

        // 1. Deep navy twilight sky gradient
        drawRect(
            brush = Brush.verticalGradient(
                colors = listOf(Color(0xFF0A0E1A), Color(0xFF13203E), Color(0xFF33293F), Color(0xFF0A0E1A)),
                startY = 0f,
                endY = h,
            )
        )

        // 2. Quiet twinkling stars
        stars.forEach { s ->
            val twinkle = 0.25f + 0.5f * ((sin(angle + s.phase) + 1f) * 0.5f)
            drawCircle(
                color = Color.White.copy(alpha = twinkle),
                radius = s.radius,
                center = Offset(s.x * w, s.y * h),
            )
        }

        // 3. Soft glowing sun halo behind mountain range
        val glowCenter = Offset(w * (0.34f + 0.02f * wave), h * 0.48f)
        drawCircle(
            brush = Brush.radialGradient(
                colors = listOf(
                    Color(0xFFFFD885).copy(alpha = 0.36f),
                    Color(0xFFFFB02E).copy(alpha = 0.12f),
                    Color.Transparent,
                ),
                center = glowCenter,
                radius = w * 0.24f,
            ),
            radius = w * 0.24f,
            center = glowCenter,
        )
        drawCircle(
            color = Color(0xFFFFE4A3).copy(alpha = 0.7f),
            radius = minOf(w, h) * 0.062f,
            center = glowCenter,
        )

        // 4. One gently drifting cloud band
        val cloudX = ((drift * w * 1.3f) % (w * 1.3f)) - w * 0.15f
        drawOval(
            color = Color(0xFFFFE0B2).copy(alpha = 0.07f),
            topLeft = Offset(cloudX - 200f, h * 0.28f),
            size = Size(400f, 32f),
        )

        // 5. Far mountains (reused Path)
        val swayFar = wave * 10f
        farPath.reset()
        farPath.moveTo(-40f + swayFar, h)
        farPath.lineTo(-40f + swayFar, h * 0.68f)
        farPath.lineTo(w * 0.16f + swayFar, h * 0.49f)
        farPath.lineTo(w * 0.32f + swayFar, h * 0.61f)
        farPath.lineTo(w * 0.48f + swayFar, h * 0.45f)
        farPath.lineTo(w * 0.66f + swayFar, h * 0.59f)
        farPath.lineTo(w * 0.84f + swayFar, h * 0.47f)
        farPath.lineTo(w + 40f + swayFar, h * 0.60f)
        farPath.lineTo(w + 40f + swayFar, h)
        farPath.close()
        drawPath(path = farPath, color = Color(0xFF1E2744))

        // 6. Mid mountains (reused Path)
        val swayMid = -wave * 16f
        midPath.reset()
        midPath.moveTo(-50f + swayMid, h)
        midPath.lineTo(-50f + swayMid, h * 0.74f)
        midPath.lineTo(w * 0.14f + swayMid, h * 0.57f)
        midPath.lineTo(w * 0.30f + swayMid, h * 0.69f)
        midPath.lineTo(w * 0.50f + swayMid, h * 0.54f)
        midPath.lineTo(w * 0.70f + swayMid, h * 0.69f)
        midPath.lineTo(w * 0.88f + swayMid, h * 0.56f)
        midPath.lineTo(w + 50f + swayMid, h * 0.66f)
        midPath.lineTo(w + 50f + swayMid, h)
        midPath.close()
        drawPath(path = midPath, color = Color(0xFF141C33))

        // 7. Foreground silhouette (reused Path)
        val swayFront = wave * 20f
        frontPath.reset()
        frontPath.moveTo(-60f + swayFront, h)
        frontPath.lineTo(-60f + swayFront, h * 0.82f)
        frontPath.lineTo(w * 0.20f + swayFront, h * 0.68f)
        frontPath.lineTo(w * 0.42f + swayFront, h * 0.79f)
        frontPath.lineTo(w * 0.66f + swayFront, h * 0.66f)
        frontPath.lineTo(w * 0.88f + swayFront, h * 0.78f)
        frontPath.lineTo(w + 60f + swayFront, h * 0.72f)
        frontPath.lineTo(w + 60f + swayFront, h)
        frontPath.close()
        drawPath(path = frontPath, color = Color(0xFF0A0E1A))
    }
}
