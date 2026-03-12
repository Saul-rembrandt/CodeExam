#!/bin/bash

# 停止并清理所有容器
echo "Stopping and cleaning up containers..."
docker-compose down -v

# 删除旧镜像（可选）
# docker rmi code-executor:latest coding-backend:latest coding-frontend:latest

echo "Cleanup complete!"
