import RedisProvider from '@adonisjs/redis/redis_provider'

export default class CatalogRedisProvider extends RedisProvider {
  async shutdown() {
    // A cache outage must not make shutdown depend on sending QUIT over Redis.
    const redis = await this.app.container.make('redis')
    await redis.disconnectAll()
  }
}
