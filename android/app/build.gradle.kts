import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Signing key for sideloaded builds: kept in this (private) repo so every build installs over the last one.
val signing = Properties().apply { rootProject.file("signing/signing.properties").inputStream().use(::load) }

android {
    namespace = "xyz.jskrnh.jasnotes"
    compileSdk = 35

    defaultConfig {
        applicationId = "xyz.jskrnh.jasnotes"
        minSdk = 26
        targetSdk = 35
        versionCode = (System.getenv("VERSION_CODE") ?: "1").toInt()
        versionName = (findProperty("appVersion") as String?) ?: "1.0"
        buildConfigField("String", "SITE_URL", "\"${findProperty("siteUrl") ?: "https://note.jskrnh.xyz/"}\"")
    }
    buildFeatures { buildConfig = true }
    lint { checkReleaseBuilds = false; abortOnError = false }

    signingConfigs {
        create("release") {
            storeFile = rootProject.file("signing/" + signing.getProperty("storeFile"))
            storePassword = signing.getProperty("storePassword")
            keyAlias = signing.getProperty("keyAlias")
            keyPassword = signing.getProperty("keyPassword")
        }
    }
    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = signingConfigs.getByName("release")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
}

kotlin {
    compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) }
}
