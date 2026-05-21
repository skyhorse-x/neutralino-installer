/**
 * 打包配置文件示例
 * 
 * 使用说明：
 * 1. 复制此文件为 platform-config.js
 * 2. 根据需要修改各平台的配置项
 * 3. 运行 npm run pack 进行打包
 * 
 * 所有配置项都是可选的，未设置的项将使用默认值
 */

export const platformConfig = {
  // macOS 平台配置
  macos: {
    dmg: {
      // DMG 窗口尺寸
      window: {
        width: 600,
        height: 450
      },
      
      // 背景图样式
      background: {
        color: '#f8f8f8', // 背景颜色
        
        // 主标题配置
        title: {
          text: '', // 留空则使用应用名称
          fontSize: 32,
          font: 'Arial Bold', // 字体名称（不含 .ttf）
          color: '#1a1a1a',
          yOffset: 80 // 距顶部距离（像素）
        },
        
        // 副标题配置
        subtitle: {
          text: 'Drag to Applications',
          fontSize: 14,
          font: 'Arial',
          color: '#666666',
          yOffset: 120
        },
        
        // 箭头配置
        arrow: {
          color: '#cccccc',
          strokeWidth: 3,
          startY: 220, // 箭头 Y 坐标
          startX: 260, // 箭头起点 X 坐标
          endX: 320 // 箭头终点 X 坐标
        }
      },
      
      // 图标配置
      icons: {
        size: 120, // 图标尺寸（像素）
        appPosition: { x: 150, y: 220 }, // 应用图标位置
        applicationsPosition: { x: 450, y: 220 } // Applications 快捷方式位置
      },
      
      // Finder 窗口配置
      finder: {
        windowBounds: { x: 100, y: 100, width: 600, height: 450 }, // 窗口位置和大小
        toolbarVisible: false, // 显示工具栏
        statusbarVisible: false, // 显示状态栏
        showsItemInfo: false // 显示项目信息
      }
    }
  },
  
  // Windows 平台配置
  windows: {
    installer: {
      // 安装器配置
      title: '', // 应用标题（留空则使用应用名称）
      setupTitle: 'Setup', // 安装器标题后缀
      appPublisher: '', // 发布者（留空则使用 package.json 的 author）
      appCopyright: '', // 版权信息（可选）
      
      // 默认安装路径
      // {autopf} = C:\\Program Files
      // {pf} = C:\\Program Files
      // {sf} = C:\\Program Files (x86)
      defaultDirName: '{autopf}\\\\{#MyAppName}'
    },
    
    // ZIP 包配置
    zip: {
      title: '' // ZIP 包名称（留空则使用应用名称）
    }
  },
  
  // Linux 平台配置
  linux: {
    // AppImage 配置
    appImage: {
      title: '', // 应用标题（留空则使用应用名称）
      category: 'Utility', // 应用分类
      // 应用分类可选值：
      // AudioVideo, Audio, Video, Development, Education, Game, Graphics,
      // Network, Office, Settings, System, Utility, Other
      description: '' // 应用描述（可选）
    },
    
    // tar.gz 包配置
    tarball: {
      title: '' // 包名称（留空则使用应用名称）
    },
    
    // .deb 包配置（如需要）
    deb: {
      package: '', // 包名（留空则使用应用名称小写）
      maintainer: '', // 维护者
      section: 'utils', // 包分类
      priority: 'optional' // 优先级
    }
  }
};

/**
 * 获取平台配置
 * @param {string} platform - 平台名称 (macos, windows, linux)
 * @returns {object} 平台配置对象
 */
export function getPlatformConfig(platform) {
  return platformConfig[platform] || {};
}

/**
 * 合并默认配置和自定义配置
 * @param {string} platform - 平台名称
 * @param {object} customConfig - 自定义配置
 * @returns {object} 合并后的配置
 */
export function mergeConfig(platform, customConfig) {
  const defaultConfig = platformConfig[platform] || {};
  
  if (!customConfig) {
    return defaultConfig;
  }
  
  // 深度合并
  return mergeDeep(defaultConfig, customConfig);
}

/**
 * 深度合并对象
 */
function mergeDeep(target, source) {
  const output = Object.assign({}, target);
  
  if (isObject(target) && isObject(source)) {
    Object.keys(source).forEach(key => {
      if (isObject(source[key])) {
        if (!(key in target)) {
          Object.assign(output, { [key]: source[key] });
        } else {
          output[key] = mergeDeep(target[key], source[key]);
        }
      } else {
        Object.assign(output, { [key]: source[key] });
      }
    });
  }
  
  return output;
}

function isObject(item) {
  return (item && typeof item === 'object' && !Array.isArray(item));
}
