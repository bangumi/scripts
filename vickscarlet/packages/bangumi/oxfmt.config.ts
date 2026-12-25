import { defineConfig } from 'oxfmt'
import rootConfig from '../../oxfmt.config.ts'

export default defineConfig({
    ...rootConfig, // 必须加上这一行，才能继承父级的格式化规则
    ignorePatterns: [...(rootConfig.ignorePatterns ?? []), 'src/*.d.ts'],
})
