# 빌드
FROM eclipse-temurin:25-jdk AS build
WORKDIR /app
COPY gradlew settings.gradle.kts build.gradle.kts ./
COPY gradle gradle
RUN sh ./gradlew dependencies --no-daemon -q
COPY src src
RUN sh ./gradlew bootJar --no-daemon
# jar를 풀어 두면 더 빨리 켜진다.
RUN java -Djarmode=tools -jar build/libs/four_studio-*-SNAPSHOT.jar extract --destination extracted && mv extracted/four_studio-*.jar extracted/app.jar

# 실행
FROM eclipse-temurin:25-jre
WORKDIR /app
RUN useradd --system --no-create-home app
COPY --from=build /app/extracted ./
USER app
# 무료 서버의 메모리(512MB)와 느린 CPU에 맞춘다.
ENV JAVA_TOOL_OPTIONS="-XX:MaxRAMPercentage=50 -XX:+UseSerialGC -XX:TieredStopAtLevel=1 -XX:MaxMetaspaceSize=160m -XX:ReservedCodeCacheSize=48m -Xss512k"
EXPOSE 8080
CMD ["java", "-jar", "app.jar"]
