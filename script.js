// 游戏核心类 (面向对象风格)
class HanoiGame {
  constructor() {
    // 游戏状态 (数组 + 对象管理)
    this.gameState = {
      disksCount: 3,
      pegs: [[], [], []], // 3个柱子的圆盘栈 (数组模拟栈：push/pop)
      moves: 0,
      isAutoSolving: false,
      selectedPegIndex: null,
      selectedDiskSize: null
    };

    // DOM 元素缓存
    this.elements = {
      diskCountInput: document.getElementById('disk-count'),
      diskSlider: document.getElementById('disk-slider'),
      resetBtn: document.getElementById('reset-btn'),
      autoSolveBtn: document.getElementById('auto-solve-btn'),
      movesCounter: document.querySelector('.moves-counter'),
      warning: document.getElementById('warning'),
      victoryModal: document.getElementById('victory-modal'),
      finalMoves: document.getElementById('final-moves'),
      playAgainBtn: document.getElementById('play-again-btn'),
      pegs: document.querySelectorAll('.peg'),
      diskStacks: document.querySelectorAll('.disk-stack')
    };

    // 初始化事件监听
    this.initEventListeners();
    // 初始化游戏
    this.resetGame();
  }

  // 初始化所有事件监听
  initEventListeners() {
    // 圆盘数量输入/滑块同步
    this.elements.diskCountInput.addEventListener('change', (e) => {
      const value = parseInt(e.target.value);
      if (value < 3) e.target.value = 3;
      if (value > 8) e.target.value = 8;
      this.elements.diskSlider.value = e.target.value;
      this.gameState.disksCount = parseInt(e.target.value);
      this.resetGame();
    });

    this.elements.diskSlider.addEventListener('input', (e) => {
      this.elements.diskCountInput.value = e.target.value;
      this.gameState.disksCount = parseInt(e.target.value);
      this.resetGame();
    });

    // 重置按钮
    this.elements.resetBtn.addEventListener('click', () => this.resetGame());

    // 自动求解按钮
    this.elements.autoSolveBtn.addEventListener('click', () => this.autoSolve());

    // 柱子点击事件 (选择/放置圆盘)
    this.elements.pegs.forEach((peg, index) => {
      peg.addEventListener('click', () => this.handlePegClick(index));
    });

    // 胜利弹窗 - 再来一局
    this.elements.playAgainBtn.addEventListener('click', () => {
      this.elements.victoryModal.style.display = 'none';
      this.resetGame();
    });
  }

  // 重置游戏状态
  resetGame() {
    // 重置状态
    this.gameState.moves = 0;
    this.gameState.isAutoSolving = false;
    this.gameState.selectedPegIndex = null;
    this.gameState.selectedDiskSize = null;

    // 重置UI状态
    this.elements.autoSolveBtn.disabled = false;
    this.elements.warning.style.display = 'none';
    this.elements.movesCounter.textContent = `移动次数: ${this.gameState.moves}`;

    // 初始化柱子的圆盘栈 (数组填充)
    this.gameState.pegs = [[], [], []];
    for (let i = this.gameState.disksCount; i >= 1; i--) {
      this.gameState.pegs[0].push(i); // 最大的圆盘在最下面
    }

    // 渲染圆盘
    this.renderDisks();
  }

  // 渲染所有圆盘 (使用forEach遍历)
  renderDisks() {
    // 清空所有圆盘
    this.elements.diskStacks.forEach(stack => stack.innerHTML = '');

    // 遍历每个柱子，渲染圆盘
    this.gameState.pegs.forEach((pegDisks, pegIndex) => {
      const stack = this.elements.diskStacks[pegIndex];
      pegDisks.forEach(diskSize => {
        const disk = document.createElement('div');
        disk.className = `disk disk-${diskSize}`;
        stack.appendChild(disk);
      });
    });
  }

  // 处理柱子点击事件 (选择/放置圆盘)
  handlePegClick(pegIndex) {
    // 自动求解时禁用点击
    if (this.gameState.isAutoSolving) return;

    // 1. 未选中任何柱子 → 选择当前柱子的顶部圆盘
    if (this.gameState.selectedPegIndex === null) {
      const selectedPegDisks = this.gameState.pegs[pegIndex];
      if (selectedPegDisks.length === 0) return; // 空柱子不能选

      // 记录选中的柱子和圆盘
      this.gameState.selectedPegIndex = pegIndex;
      this.gameState.selectedDiskSize = selectedPegDisks[selectedPegDisks.length - 1];

      // 高亮选中的圆盘
      const stack = this.elements.diskStacks[pegIndex];
      const topDisk = stack.lastChild;
      if (topDisk) topDisk.classList.add('selected');
    } 
    // 2. 已选中柱子 → 尝试将圆盘移动到当前柱子
    else {
      const fromPegIndex = this.gameState.selectedPegIndex;
      const toPegIndex = pegIndex;

      // 验证移动是否有效
      if (this.isValidMove(fromPegIndex, toPegIndex)) {
        // 执行移动
        this.executeMove(fromPegIndex, toPegIndex);
        // 检查是否胜利
        if (this.checkWin()) {
          this.showVictory();
        }
      } else {
        // 无效移动 → 显示警告
        this.showWarning();
      }

      // 取消选中状态
      this.clearSelection();
    }
  }

  // 验证移动是否有效
  isValidMove(fromPegIndex, toPegIndex) {
    // 不能移动到同一柱子
    if (fromPegIndex === toPegIndex) return false;

    const fromPegDisks = this.gameState.pegs[fromPegIndex];
    const toPegDisks = this.gameState.pegs[toPegIndex];
    const movingDiskSize = fromPegDisks[fromPegDisks.length - 1];

    // 目标柱子为空 → 有效
    if (toPegDisks.length === 0) return true;
    // 移动的圆盘 < 目标柱子顶部圆盘 → 有效
    const targetDiskSize = toPegDisks[toPegDisks.length - 1];
    return movingDiskSize < targetDiskSize;
  }

  // 执行移动 (数组push/pop核心操作)
  executeMove(fromPegIndex, toPegIndex) {
    // 从源柱子弹出顶部圆盘
    const movedDisk = this.gameState.pegs[fromPegIndex].pop();
    // 推入目标柱子
    this.gameState.pegs[toPegIndex].push(movedDisk);
    // 移动次数+1
    this.gameState.moves++;
    // 更新UI
    this.elements.movesCounter.textContent = `移动次数: ${this.gameState.moves}`;
    // 重新渲染
    this.renderDisks();
  }

  // 清除选中状态
  clearSelection() {
    // 移除所有圆盘的选中样式
    document.querySelectorAll('.disk.selected').forEach(disk => {
      disk.classList.remove('selected');
    });
    // 重置选中状态
    this.gameState.selectedPegIndex = null;
    this.gameState.selectedDiskSize = null;
  }

  // 显示警告
  showWarning() {
    this.elements.warning.style.display = 'block';
    // 3秒后隐藏 (动画已在CSS中定义)
    setTimeout(() => {
      this.elements.warning.style.display = 'none';
    }, 4000);
  }

  // 检查是否胜利 (所有圆盘移到第三个柱子)
  checkWin() {
    return this.gameState.pegs[2].length === this.gameState.disksCount;
  }

  // 显示胜利弹窗
  showVictory() {
    this.elements.finalMoves.textContent = this.gameState.moves;
    this.elements.victoryModal.style.display = 'block';
    this.elements.autoSolveBtn.disabled = true;
  }

  // 自动求解 (递归算法 + 延时执行)
  async autoSolve() {
    // 禁用控制
    this.gameState.isAutoSolving = true;
    this.elements.autoSolveBtn.disabled = true;
    this.elements.resetBtn.disabled = true;
    this.elements.diskCountInput.disabled = true;
    this.elements.diskSlider.disabled = true;

    // 递归求解核心函数
    const solve = async (n, from, to, aux) => {
      if (n === 1) {
        // 移动单个圆盘 (加延时，模拟动画)
        await new Promise(resolve => setTimeout(() => {
          this.executeMove(from, to);
          resolve();
        }, 800));
        return;
      }
      await solve(n - 1, from, aux, to);
      await solve(1, from, to, aux);
      await solve(n - 1, aux, to, from);
    };

    // 执行递归求解
    await solve(this.gameState.disksCount, 0, 2, 1);

    // 求解完成后检查胜利
    if (this.checkWin()) {
      this.showVictory();
    }

    // 恢复控制
    this.gameState.isAutoSolving = false;
    this.elements.resetBtn.disabled = false;
    this.elements.diskCountInput.disabled = false;
    this.elements.diskSlider.disabled = false;
  }
}

// 页面加载后初始化游戏
document.addEventListener('DOMContentLoaded', () => {
  new HanoiGame();
});