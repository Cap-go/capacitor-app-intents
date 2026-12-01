// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "CapgoCapacitorAppIntents",
    platforms: [.iOS(.v16)],
    products: [
        .library(
            name: "CapgoCapacitorAppIntents",
            targets: ["CapgoCapacitorAppIntents"])
    ],
    dependencies: [
        .package(url: "https://github.com/ionic-team/capacitor.git", from: "9.0.0")
    ],
    targets: [
        .target(
            name: "CapgoCapacitorAppIntents",
            dependencies: [
                .product(name: "Capacitor", package: "capacitor")
            ],
            path: "ios/Sources/CapgoAppIntentsPlugin"),
        .testTarget(
            name: "CapgoCapacitorAppIntentsTests",
            dependencies: ["CapgoCapacitorAppIntents"],
            path: "ios/Tests/CapgoAppIntentsPluginTests")
    ]
)
