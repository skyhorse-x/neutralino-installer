/**
 * 各平台打包配置文件
 * 可自定义各平台的样式、标题、图标等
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
        color: '#f8f8f8',
        title: {
          text: '', // 留空则使用应用名称
          fontSize: 32,
          font: 'Arial Bold',
          color: '#1a1a1a',
          yOffset: 80 // 距顶部距离
        },
        subtitle: {
          text: 'Drag to Applications',
          fontSize: 14,
          font: 'Arial',
          color: '#666666',
          yOffset: 120 // 距顶部距离
        },
        arrow: {
          color: '#cccccc',
          strokeWidth: 3,
          startY: 220, // Y 坐标
          startX: 260,
          endX: 320
        }
      },
      
      // 图标配置
      icons: {
        size: 120,
        appPosition: { x: 150, y: 220 },
        applicationsPosition: { x: 450, y: 220 }
      },
      
      // Finder 窗口配置
      finder: {
        windowBounds: { x: 100, y: 100, width: 600, height: 450 },
        toolbarVisible: false,
        statusbarVisible: false,
        showsItemInfo: false
      }
    }
  },
  
  // Windows 平台配置
  windows: {
    installer: {
      // Inno Setup 配置
      title: '', // 留空则使用应用名称
      setupTitle: 'Setup',
      appPublisher: '',
      appCopyright: '',
      
      // 安装器图标
      icon: '', // 留空则使用默认图标
      
      // 安装路径
      defaultDirName: '{pf}\\\\{APPNAME}'
    },
    
    // ZIP 包配置
    zip: {
      title: '' // 留空则使用应用名称
    }
  },
  
  // Linux 平台配置
  linux: {
    // AppImage 配置
  appImage: {
      title: '', // 留空则使用应用名称
      category: 'Utility',
      description: ''
    },
    
    // tar.gz 包配置
    tarball: {
      title: '' // 留空则使用应用名称
    },
    
    // .deb 包配置（如需要）
    deb: {
      package: '', // 包名，留空则使用应用名称小写
      maintainer: '',
      section: 'utils',
      priority: 'optional'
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
