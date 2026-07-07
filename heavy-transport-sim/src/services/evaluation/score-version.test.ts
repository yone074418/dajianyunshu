import { describe, it, expect } from 'vitest'
import { SCORE_RULES_VERSION } from './score-rule'
import { getScoreVersionInfo, getScoreRuleVersion } from './score-calculator'
import {
  getLatestWeightConfig,
  getWeightConfig,
} from '../../config/evaluation-weight'

describe('score-version', () => {
  describe('评分规则版本', () => {
    it('SCORE_RULES_VERSION 格式正确', () => {
      expect(SCORE_RULES_VERSION).toMatch(/^score-v\d+\.\d+$/)
    })

    it('getScoreRuleVersion 返回一致', () => {
      expect(getScoreRuleVersion()).toBe(SCORE_RULES_VERSION)
    })

    it('当前版本为 score-v1.0', () => {
      expect(SCORE_RULES_VERSION).toBe('score-v1.0')
    })
  })

  describe('权重配置版本', () => {
    it('最新权重版本为 v1.0', () => {
      const config = getLatestWeightConfig()
      expect(config.version).toBe('v1.0')
    })

    it('v1.0 权重配置存在且有效', () => {
      const config = getWeightConfig('v1.0')
      expect(config).not.toBeNull()
      expect(config!.version).toBe('v1.0')
    })

    it('不存在的版本返回 null', () => {
      expect(getWeightConfig('v99.99')).toBeNull()
    })
  })

  describe('评分版本信息', () => {
    it('包含规则版本和权重版本', () => {
      const info = getScoreVersionInfo()
      expect(info.ruleVersion).toBe('score-v1.0')
      expect(info.weightVersion).toBe('v1.0')
    })

    it('包含创建时间', () => {
      const info = getScoreVersionInfo()
      expect(info.createdAt).toBeTruthy()
      const time = new Date(info.createdAt)
      expect(time.getTime()).not.toBeNaN()
    })

    it('指定权重版本', () => {
      const info = getScoreVersionInfo('v1.0')
      expect(info.weightVersion).toBe('v1.0')
    })

    it('未知权重版本显示 unknown', () => {
      const info = getScoreVersionInfo('v99.99')
      expect(info.weightVersion).toBe('unknown')
    })
  })

  describe('版本兼容性', () => {
    it('权重版本与评分规则版本独立', () => {
      const info = getScoreVersionInfo()
      expect(info.ruleVersion).not.toBe(info.weightVersion)
    })

    it('权重配置包含所有4个一级指标', () => {
      const config = getLatestWeightConfig()
      expect(config.categories).toHaveLength(4)
    })

    it('权重配置包含所有13个二级指标', () => {
      const config = getLatestWeightConfig()
      expect(config.subCategories).toHaveLength(13)
    })

    it('权重配置包含所有17个评分项', () => {
      const config = getLatestWeightConfig()
      expect(config.indexes).toHaveLength(17)
    })
  })
})
