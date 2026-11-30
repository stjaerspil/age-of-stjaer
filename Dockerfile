# 1. Klienten: TypeScript, Vite og Phaser.
FROM node:22-alpine AS client
WORKDIR /client
COPY client/package*.json ./
RUN npm ci --ignore-scripts
COPY client/ ./
RUN npm run build

# 2. Værten: .NET 10 minimal API, der leverer klienten.
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY global.json Directory.Build.props ./
COPY src/AgeOfStjaer.Web/ ./AgeOfStjaer.Web/
RUN dotnet publish AgeOfStjaer.Web -c Release -o /app
COPY --from=client /client/dist /app/wwwroot

# 3. Kørsel.
FROM mcr.microsoft.com/dotnet/aspnet:10.0
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app .
USER app
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s CMD curl -fsS http://127.0.0.1:8080/healthz || exit 1
ENTRYPOINT ["dotnet", "AgeOfStjaer.Web.dll"]
