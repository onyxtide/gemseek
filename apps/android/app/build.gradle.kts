plugins { id("com.android.application") }

android {
    namespace = "app.gemseek.android"
    compileSdk = 36

    defaultConfig {
        applicationId = "app.gemseek.android"
        minSdk = 29
        targetSdk = 36
        versionCode = 1
        versionName = "0.1.0"
        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }
    buildTypes {
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }
    buildTypes {
        // What a release on GitHub holds until there is an upload key: not debuggable, signed with a throwaway key.
        create("preview") {
            initWith(getByName("release"))
            isMinifyEnabled = false
            isShrinkResources = false
            signingConfig = signingConfigs.getByName("debug")
        }
    }
    testBuildType = "preview"
    buildFeatures { buildConfig = true }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    lint {
        warningsAsErrors = true
        // New releases must not break a build, and UseKtx asks for a library that the app does without.
        disable += listOf("GradleDependency", "NewerVersionAvailable", "AndroidGradlePluginVersion", "OldTargetApi", "UseKtx")
        textReport = true
    }
    packaging { resources.excludes += "META-INF/{AL2.0,LGPL2.1}" }
}

tasks.withType<Test>().configureEach {
    systemProperty("gemseek.addressCases", rootDir.resolve("../address-cases.tsv").path)
}

// The app itself uses only the Android system and the Kotlin standard library.
dependencies {
    testImplementation("junit:junit:4.13.2")
    androidTestImplementation("androidx.test:runner:1.7.0")
    androidTestImplementation("androidx.test.ext:junit:1.3.0")
    androidTestImplementation("androidx.test.uiautomator:uiautomator:2.3.0")
}
