plugins {
    id("com.android.application")
}

android {
    namespace = "id.sarama.infodesa"
    compileSdk = 35

    defaultConfig {
        applicationId = "id.sarama.infodesa"
        minSdk = 23
        targetSdk = 35
        versionCode = 3
        versionName = "1.1.0"
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_11
        targetCompatibility = JavaVersion.VERSION_11
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
        debug {
            isMinifyEnabled = false
            isShrinkResources = false
        }
    }
}
